import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { openWorkbenchDb, type Migration } from '@workbench/host/db'
import { PLM_VERSIONS } from '@workbench/contracts/types'
import { loadPaths, loadServicesState, projectPaths, savePaths } from '../src/host/plm-config.ts'

const MIGRATIONS: readonly Migration[] = [
  { version: 1, sql: 'CREATE TABLE app_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);' },
]

function freshDb() {
  return openWorkbenchDb(':memory:', MIGRATIONS)
}

describe('项目路径', () => {
  test('没存过时每个版本都有一份空列表，不是 undefined', () => {
    const db = freshDb()
    const paths = loadPaths(db)

    for (const version of PLM_VERSIONS) {
      assert.deepEqual(paths[version], [])
    }
  })

  test('存进去的路径清洗后原样读回：统一正斜杠、去空行', () => {
    const db = freshDb()
    savePaths(db, { v20: 'D:\\plm\\a\n\nE:\\plm\\b', v11: '', 'v20-backend': '' })

    assert.deepEqual(projectPaths(db, 'v20'), ['D:/plm/a', 'E:/plm/b'])
    assert.deepEqual(projectPaths(db, 'v11'), [])
  })

  test('库里的值是坏 JSON 时不抛，退回空列表', () => {
    const db = freshDb()
    // 真实的存储键（plm-config.ts 里的 PATHS_KEY），坏值必须被兜住
    db.kvSet('services.paths', 'not json')

    assert.deepEqual(projectPaths(db, 'v20'), [])
  })

  test('页签读回：只认三个合法值，坏值退回日志', () => {
    const db = freshDb()
    db.kvSet('services.state', JSON.stringify({ tab: 'ports' }))
    assert.equal(loadServicesState(db).tab, 'ports')

    db.kvSet('services.state', JSON.stringify({ tab: 'nope' }))
    assert.equal(loadServicesState(db).tab, 'logs')
  })

  test('库里的值形状不对（缺版本键）时也补齐成空列表', () => {
    const db = freshDb()
    db.kvSet('services.paths', JSON.stringify({ v20: ['D:/plm/a'] }))

    assert.deepEqual(projectPaths(db, 'v20'), ['D:/plm/a'])
    // 缺的那两个版本必须是 []，不能是 undefined——扫描与代理同步会直接遍历它
    assert.deepEqual(projectPaths(db, 'v11'), [])
    assert.deepEqual(projectPaths(db, 'v20-backend'), [])
  })
})
