/** SQLite：workbench.db 的开库、迁移与 app_kv。所有持久化只经这一个文件。 */
import { DatabaseSync } from 'node:sqlite'
import { join } from 'node:path'
import { app } from 'electron'
import { COMMUNITY_DDL } from './services/community-schema'

interface Migration {
  version: number
  sql: string
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE documents (id TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE tags (id TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE app_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `,
  },
  {
    // 社群归档：动态、评论、接口原始响应（ADR 0008）
    version: 2,
    sql: COMMUNITY_DDL,
  },
]

function open(): DatabaseSync {
  const db = new DatabaseSync(join(app.getPath('userData'), 'workbench.db'))
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA synchronous = NORMAL')
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY)')
  const applied = new Set(
    db
      .prepare('SELECT version FROM schema_migrations')
      .all()
      .map((row) => Number(row.version)),
  )
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue
    db.exec('BEGIN')
    try {
      db.exec(migration.sql)
      db.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(migration.version)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  return db
}

export const db: DatabaseSync = open()

/** 读一个应用级键（app_kv 表）；不存在返回 null。 */
export function kvGet(key: string): string | null {
  const row = db.prepare('SELECT value FROM app_kv WHERE key = ?').get(key)
  return row === undefined ? null : String(row.value)
}

/** 写一个应用级键（app_kv 表）。 */
export function kvSet(key: string, value: string): void {
  db.prepare(
    'INSERT INTO app_kv (key, value) VALUES (?, ?) ' +
      'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, value)
}
