/** 主进程的数据存储：SQLite 实现。所有取数与改数的唯一落点，实体整行存 JSON。 */
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import type { DocPatch, NewDoc, NewTag } from '@workbench/contracts/types'
import type { Doc, Snapshot, Tag } from '@workbench/contracts/types'
import { collectSubtree } from '@workbench/contracts/tree'
import type { WorkbenchDb } from '@workbench/host/db'
import { createSeed } from './seed.ts'

const TABLES = ['documents', 'tags'] as const
type Table = (typeof TABLES)[number]

/** 原型阶段 mock-data.json 的形状；首次启动时迁进 SQLite 后删除。 */
interface LegacyFile {
  version: number
  data: { documents?: Doc[]; tags?: Tag[] }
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
  // 显式字段而非构造参数属性：Node 的 strip-only 类型擦除不支持参数属性，
  // 而这份代码要能被 `node --test` 直接跑（ADR 0012 的可测性目标）。
  readonly #db: WorkbenchDb
  readonly #userDataDir: string

  /**
   * userData 路径由组合根注入：本类不 import electron，
   * 这样它能在纯 Node 里用 `:memory:` 测（ADR 0011、ADR 0012）。
   */
  constructor(db: WorkbenchDb, userDataDir: string) {
    this.#db = db
    this.#userDataDir = userDataDir
    this.init()
  }

  snapshot(): Snapshot {
    return { documents: this.readAll<Doc>('documents'), tags: this.readAll<Tag>('tags') }
  }

  // ── 文档 ──────────────────────────────────────────────
  createDoc(input: NewDoc): Doc {
    const now = new Date().toISOString()
    const siblings = this.readAll<Doc>('documents').filter(
      (doc) => doc.parentId === (input.parentId ?? null),
    )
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
    this.writeRow('documents', doc)
    return structuredClone(doc)
  }

  updateDoc(id: string, patch: DocPatch): Doc {
    const doc = this.findDoc(id)
    const next = { ...doc, ...patch, updatedAt: new Date().toISOString() }
    this.writeRow('documents', next)
    return structuredClone(next)
  }

  /** 删除一棵子树（含自身），返回被删的全部 id。 */
  removeDoc(id: string): string[] {
    const removed = collectSubtree(this.readAll<Doc>('documents'), id)
    this.#db.transaction(() => {
      for (const target of removed) this.deleteRow('documents', target)
    })
    return removed
  }

  // ── 标签 ──────────────────────────────────────────────
  createTag(input: NewTag): Tag {
    const tag: Tag = { id: randomUUID(), name: input.name.trim(), color: input.color }
    this.writeRow('tags', tag)
    return structuredClone(tag)
  }

  updateTag(id: string, patch: Partial<Tag>): Tag {
    const tag = this.findTag(id)
    const next = { ...tag, ...patch }
    this.writeRow('tags', next)
    return structuredClone(next)
  }

  removeTag(id: string): void {
    this.findTag(id)
    this.#db.transaction(() => {
      this.deleteRow('tags', id)
      for (const doc of this.readAll<Doc>('documents')) {
        if (!doc.tagIds.includes(id)) continue
        this.writeRow('documents', { ...doc, tagIds: doc.tagIds.filter((tagId) => tagId !== id) })
      }
    })
  }

  // ── 私有 ──────────────────────────────────────────────
  private readAll<T>(table: Table): T[] {
    return this.#db
      .prepare(`SELECT data FROM ${table} ORDER BY json_extract(data, '$.order'), id`)
      .all()
      .map((row) => JSON.parse(String(row.data)) as T)
  }

  private writeRow<T extends { id: string }>(table: Table, entity: T): void {
    this.#db
      .prepare(
        `INSERT INTO ${table} (id, data) VALUES (?, ?) ` +
          'ON CONFLICT(id) DO UPDATE SET data = excluded.data',
      )
      .run(entity.id, JSON.stringify(entity))
  }

  private deleteRow(table: Table, id: string): void {
    this.#db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(id)
  }

  /**
   * 初始化只做一次，用 app_kv 里的 seeded 标记判断；「实体表非空」不可靠——
   * 用户删光全部数据后重启，表为空但不该重新灌演示数据。
   */
  private init(): void {
    if (this.#db.kvGet('seeded')) return
    if (this.importLegacyJson()) {
      this.#db.kvSet('seeded', '1')
      return
    }
    this.insertSeed()
    this.#db.kvSet('seeded', '1')
  }

  private importLegacyJson(): boolean {
    const file = join(this.#userDataDir, 'mock-data.json')
    if (!existsSync(file)) return false
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8')) as LegacyFile
      const docs = parsed.version === 1 ? (parsed.data.documents ?? []) : []
      const tags = parsed.version === 1 ? (parsed.data.tags ?? []) : []
      if (docs.length === 0 && tags.length === 0) return false
      this.#db.transaction(() => {
        for (const doc of docs) this.writeRow('documents', pickDoc(doc))
        for (const tag of tags) this.writeRow('tags', tag)
      })
      unlinkSync(file)
      return true
    } catch {
      return false // 旧文件保留,下次启动重试
    }
  }

  private insertSeed(): void {
    const seed = createSeed()
    this.#db.transaction(() => {
      for (const doc of seed.documents) this.writeRow('documents', doc)
      for (const tag of seed.tags) this.writeRow('tags', tag)
    })
  }

  private findDoc(id: string): Doc {
    const row = this.#db.prepare('SELECT data FROM documents WHERE id = ?').get(id)
    if (!row) throw new Error(`文档不存在:${id}`)
    return JSON.parse(String(row.data)) as Doc
  }

  private findTag(id: string): Tag {
    const row = this.#db.prepare('SELECT data FROM tags WHERE id = ?').get(id)
    if (!row) throw new Error(`标签不存在:${id}`)
    return JSON.parse(String(row.data)) as Tag
  }
}
