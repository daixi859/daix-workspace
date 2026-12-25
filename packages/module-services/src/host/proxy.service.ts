/** 代理配置：存 app_kv；导入与同步以 v20 项目目录的 proxy-url-list-new.json 为准。 */
import { extractHosts } from '@workbench/contracts/proxy'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { OpResult, ProxyData, ProxyEntry } from '@workbench/contracts/types'
import type { WorkbenchDb } from '@workbench/host/db'
import { projectPaths } from './plm-config.ts'
import { IpcError, opResult } from '@workbench/host/result'

const KEY = 'proxy.data'

function sanitizeProxyData(input: unknown): ProxyData {
  const raw = (input ?? {}) as Partial<ProxyData>
  const entries: ProxyEntry[] = Array.isArray(raw.entries)
    ? raw.entries
        .filter(
          (entry): entry is ProxyEntry =>
            !!entry &&
            typeof entry === 'object' &&
            typeof entry.key === 'string' &&
            typeof entry.value === 'string',
        )
        .map((entry) => ({ key: entry.key, value: entry.value, locked: entry.locked === true }))
    : []
  const hosts: string[] = Array.isArray(raw.hosts)
    ? raw.hosts.filter((host): host is string => typeof host === 'string')
    : []
  const index =
    typeof raw.selectedHostIndex === 'number' && Number.isInteger(raw.selectedHostIndex)
      ? Math.max(0, Math.min(Math.max(0, hosts.length - 1), raw.selectedHostIndex))
      : 0
  return { hosts, entries, selectedHostIndex: index }
}

function loadProxy(db: WorkbenchDb): ProxyData {
  const raw = db.kvGet(KEY)
  if (raw !== null) {
    try {
      return sanitizeProxyData(JSON.parse(raw))
    } catch {
      // 库里的值坏了：走项目导入兜底
    }
  }
  const imported = importFromProjects(db)
  if (imported) {
    saveProxy(db, imported)
    return imported
  }
  return { hosts: [], entries: [], selectedHostIndex: 0 }
}

function saveProxy(db: WorkbenchDb, data: ProxyData): void {
  db.kvSet(KEY, JSON.stringify(data))
}

/** 读第一个含条目的 v20 项目里的 proxy-url-list-new.json；都没有则返回 null。 */
function importFromProjects(db: WorkbenchDb): ProxyData | null {
  for (const dir of projectPaths(db, 'v20')) {
    let map: unknown
    try {
      map = JSON.parse(readFileSync(join(dir, 'proxy-url-list-new.json'), 'utf8'))
    } catch {
      continue
    }
    if (!map || typeof map !== 'object' || Array.isArray(map)) continue
    const entries: ProxyEntry[] = Object.entries(map)
      .filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => ({ key, value: String(value), locked: false }))
    if (entries.length > 0) {
      return { hosts: extractHosts(entries), entries, selectedHostIndex: 0 }
    }
  }
  return null
}

/** 把已保存的条目写回所有 v20 项目；返回成功与失败的项目数。 */
function syncToProjects(db: WorkbenchDb): { synced: number; failed: number } {
  const data = loadProxy(db)
  if (data.entries.length === 0) throw new IpcError('没有可同步的条目')
  const paths = projectPaths(db, 'v20')
  if (paths.length === 0) throw new IpcError('未配置 v20 项目路径 — 到 设置 → 服务管理 里填')

  const obj: Record<string, string> = {}
  for (const entry of data.entries) if (entry.key !== '') obj[entry.key] = entry.value
  const json = JSON.stringify(obj, null, 2)

  let synced = 0
  let failed = 0
  for (const dir of paths) {
    try {
      writeFileSync(join(dir, 'proxy-url-list-new.json'), json)
      synced += 1
    } catch {
      // 单个项目失败不阻塞其余
      failed += 1
    }
  }
  return { synced, failed }
}

/** 代理配置服务：读取、保存、从项目导入、同步回项目。 */
export class ProxyService {
  constructor(private readonly db: WorkbenchDb) {}

  load(): ProxyData {
    return loadProxy(this.db)
  }

  save(data: ProxyData): void {
    saveProxy(this.db, data)
  }

  importFromProjects(): Promise<OpResult<ProxyData>> {
    return opResult(() => {
      const data = importFromProjects(this.db)
      if (!data)
        throw new IpcError(
          '项目目录下未找到 proxy-url-list-new.json — 先到 设置 → 服务管理 配置 v20 项目路径',
        )
      return data
    })
  }

  sync(): Promise<OpResult<number>> {
    return opResult(() => {
      const { synced, failed } = syncToProjects(this.db)
      if (failed > 0) throw new IpcError('同步完成：' + synced + ' 个成功，' + failed + ' 个失败')
      return synced
    })
  }
}
