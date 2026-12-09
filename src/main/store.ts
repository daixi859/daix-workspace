/** 主进程的数据存储：SQLite 实现。所有取数与改数的唯一落点，实体整行存 JSON。 */
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import type { DocPatch, NewDoc, NewTag } from '@shared/api'
import type { Doc, Snapshot, Tag } from '@shared/types'
import { collectSubtree } from '@shared/tree'
import { db, kvGet, kvSet } from './db'
import { createSeed } from './seed'

const TABLES = ['documents', 'tags'] as const
type Table = (typeof TABLES)[number]

/** 原型阶段 mock-data.json 的形状；首次启动时迁进 SQLite 后删除。 */
interface LegacyFile {
  version: number
  data: { documents?: Doc[]; tags?: Tag[] }
}

function readAll<T>(table: Table): T[] {
  return db
    .prepare(`SELECT data FROM ${table} ORDER BY json_extract(data, '$.order'), id`)
    .all()
    .map((row) => JSON.parse(String(row.data)) as T)
}

function writeRow<T extends { id: string }>(table: Table, entity: T): void {
  db.prepare(
    `INSERT INTO ${table} (id, data) VALUES (?, ?) `
      + 'ON CONFLICT(id) DO UPDATE SET data = excluded.data',
  ).run(entity.id, JSON.stringify(entity))
}

function deleteRow(table: Table, id: string): void {
  db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id)
}

function transaction<T>(work: () => T): T {
  db.exec('BEGIN')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function nextOrder(items: { order: number }[]): number {
  return items.reduce((acc, item) => Math.max(acc, item.order), -1) + 1
}

/** 旧数据里的文档带 authorId（成员已删），按白名单重建，多余字段丢弃。 */
function pickDoc(raw: Doc & { authorId?: unknown }): Doc {
  return {
    id: raw.id,
    title: raw.title,
    parentId: raw.parentId ?? null,
    kind: raw.kind === 'folder' ? 'folder' : 'doc',
    content: raw.content ?? '',
    tagIds: Array.isArray(raw.tagIds) ? raw.tagIds : [],
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    order: raw.order ?? 0,
  }
}

export class Store {
  constructor() {
    this.init()
  }

  snapshot(): Snapshot {
    return { documents: readAll<Doc>('documents'), tags: readAll<Tag>('tags') }
  }

  reset(): Snapshot {
    transaction(() => {
      for (const table of TABLES) db.prepare(`DELETE FROM ${table}`).run()
      this.insertSeed()
    })
    return this.snapshot()
  }

  // ── 文档 ──────────────────────────────────────────────
  createDoc(input: NewDoc): Doc {
    const now = new Date().toISOString()
    const siblings = readAll<Doc>('documents').filter((doc) => doc.parentId === (input.parentId ?? null))
    const doc: Doc = {
      id: randomUUID(),
      title: input.title.trim(),
      parentId: input.parentId ?? null,
      kind: input.kind,
      content: input.content ?? (input.kind === 'doc' ? `# ${input.title.trim()}\n\n` : ''),
      tagIds: input.tagIds ?? [],
      createdAt: now,
      updatedAt: now,
      order: input.order ?? nextOrder(siblings),
    }
    writeRow('documents', doc)
    return structuredClone(doc)
  }

  updateDoc(id: string, patch: DocPatch): Doc {
    const doc = this.findDoc(id)
    const next = { ...doc, ...patch, updatedAt: new Date().toISOString() }
    writeRow('documents', next)
    return structuredClone(next)
  }

  /** 删除一棵子树（含自身），返回被删的全部 id。 */
  removeDoc(id: string): string[] {
    const removed = collectSubtree(readAll<Doc>('documents'), id)
    transaction(() => {
      for (const target of removed) deleteRow('documents', target)
    })
    return removed
  }

  // ── 标签 ──────────────────────────────────────────────
  createTag(input: NewTag): Tag {
    const tag: Tag = { id: randomUUID(), name: input.name.trim(), color: input.color }
    writeRow('tags', tag)
    return structuredClone(tag)
  }

  updateTag(id: string, patch: Partial<Tag>): Tag {
    const tag = this.findTag(id)
    const next = { ...tag, ...patch }
    writeRow('tags', next)
    return structuredClone(next)
  }

  removeTag(id: string): void {
    this.findTag(id)
    transaction(() => {
      deleteRow('tags', id)
      for (const doc of readAll<Doc>('documents')) {
        if (!doc.tagIds.includes(id)) continue
        writeRow('documents', { ...doc, tagIds: doc.tagIds.filter((tagId) => tagId !== id) })
      }
    })
  }

  // ── 私有 ──────────────────────────────────────────────
  /**
   * 初始化只做一次，用 app_kv 里的 seeded 标记判断；「实体表非空」不可靠——
   * 用户删光全部数据后重启，表为空但不该重新灌演示数据。
   */
  private init(): void {
    if (kvGet('seeded')) return
    if (this.importLegacyJson()) {
      kvSet('seeded', '1')
      return
    }
    this.insertSeed()
    kvSet('seeded', '1')
  }

  private importLegacyJson(): boolean {
    const file = join(app.getPath('userData'), 'mock-data.json')
    if (!existsSync(file)) return false
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as LegacyFile
      const docs = parsed.version === 1 ? (parsed.data.documents ?? []) : []
      const tags = parsed.version === 1 ? (parsed.data.tags ?? []) : []
      if (docs.length === 0 && tags.length === 0) return false
      transaction(() => {
        for (const doc of docs) writeRow('documents', pickDoc(doc))
        for (const tag of tags) writeRow('tags', tag)
      })
      unlinkSync(file)
      return true
    } catch {
      return false // 旧文件保留,下次启动重试
    }
  }

  private insertSeed(): void {
    const seed = createSeed()
    transaction(() => {
      for (const doc of seed.documents) writeRow('documents', doc)
      for (const tag of seed.tags) writeRow('tags', tag)
    })
  }

  private findDoc(id: string): Doc {
    const row = db.prepare('SELECT data FROM documents WHERE id = ?').get(id)
    if (!row) throw new Error(`文档不存在:${id}`)
    return JSON.parse(String(row.data)) as Doc
  }

  private findTag(id: string): Tag {
    const row = db.prepare('SELECT data FROM tags WHERE id = ?').get(id)
    if (!row) throw new Error(`标签不存在:${id}`)
    return JSON.parse(String(row.data)) as Tag
  }
}
