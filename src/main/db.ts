/** SQLite：开库、迁移与 app_kv。所有持久化只经这一个文件，句柄由组合根显式传入。 */
import { DatabaseSync } from 'node:sqlite'
import type { StatementSync } from 'node:sqlite'
import { COMMUNITY_DDL } from './lib/community-schema'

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

/** 库的显式句柄：谁需要持久化，谁就把它拿到手上，不在 import 时自建。 */
export interface WorkbenchDb {
  exec(sql: string): void
  prepare(sql: string): StatementSync
  /** 在一个事务里跑同步函数；抛错即回滚。 */
  transaction<T>(work: () => T): T
  /** 读一个应用级键（app_kv 表）；不存在返回 null。 */
  kvGet(key: string): string | null
  kvSet(key: string, value: string): void
}

/** 逐条跑还没记录的迁移；每条迁移一个事务，失败就停在这里，下一次启动重试。 */
function migrate(db: WorkbenchDb): void {
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY)')
  const applied = new Set(
    db
      .prepare('SELECT version FROM schema_migrations')
      .all()
      .map((row) => Number(row.version)),
  )
  for (const migration of MIGRATIONS) {
    if (applied.has(migration.version)) continue
    db.transaction(() => {
      db.exec(migration.sql)
      db.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(migration.version)
    })
  }
}

/** 打开（必要时建表、迁移）一个库。传 ':memory:' 就是一次性的内存库，给测试用。 */
export function openWorkbenchDb(file: string): WorkbenchDb {
  const database = new DatabaseSync(file)
  const db: WorkbenchDb = {
    exec: (sql) => database.exec(sql),
    prepare: (sql) => database.prepare(sql),
    transaction<T>(work: () => T): T {
      database.exec('BEGIN')
      try {
        const result = work()
        database.exec('COMMIT')
        return result
      } catch (error) {
        database.exec('ROLLBACK')
        throw error
      }
    },
    kvGet: (key) => {
      const row = database.prepare('SELECT value FROM app_kv WHERE key = ?').get(key)
      return row === undefined ? null : String(row.value)
    },
    kvSet: (key, value) => {
      database
        .prepare(
          'INSERT INTO app_kv (key, value) VALUES (?, ?) ' +
            'ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        )
        .run(key, value)
    },
  }
  // WAL 与同步级别是库文件上的持久设置，但打开时仍显式设一遍，避免旧库沿用到意外取值
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA synchronous = NORMAL')
  migrate(db)
  return db
}
