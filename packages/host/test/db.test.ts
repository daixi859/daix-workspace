import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, test } from 'node:test'
import { openWorkbenchDb, type Migration } from '../src/db.ts'

const dirs: string[] = []

function tempDbPath(): string {
  const dir = mkdtempSync(join(tmpdir(), 'host-test-'))
  dirs.push(dir)
  return join(dir, 'workbench.db')
}

after(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
})

/** 不带 IF NOT EXISTS：若迁移被重复执行，SQLite 会直接抛「table already exists」。 */
const MIGRATIONS: readonly Migration[] = [
  { version: 1, sql: 'CREATE TABLE things (id TEXT PRIMARY KEY, data TEXT NOT NULL);' },
]

describe('openWorkbenchDb', () => {
  test('同一份迁移在一个库上只跑一次', () => {
    const file = tempDbPath()

    const first = openWorkbenchDb(file, MIGRATIONS)
    const rows = first.prepare('SELECT version FROM schema_migrations').all()
    assert.deepEqual(
      rows.map((row) => Number(row.version)),
      [1],
    )

    // 第二次打开同一个文件：迁移已记录，不能重跑（否则 CREATE TABLE 会抛）
    const second = openWorkbenchDb(file, MIGRATIONS)
    assert.deepEqual(
      second.prepare('SELECT version FROM schema_migrations').all().map((row) => Number(row.version)),
      [1],
    )

    // 句柄能关，文件才删得掉（Windows 上尤其明显）
    first.close()
    second.close()
  })


})

