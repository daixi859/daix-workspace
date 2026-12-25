import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { Store } from '../src/host/store.ts'
import { openWorkbenchDb, type Migration } from '@workbench/host/db'

/** Store 需要的两张表与 app_kv；store 的种子初始化会写文档与标签。 */
const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE documents (id TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE tags (id TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE app_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    `,
  },
]

/** 新建一个已灌好演示数据的 Store；userData 传空目录，旧文件迁移不触发。 */
function freshStore(): Store {
  const db = openWorkbenchDb(':memory:', MIGRATIONS)
  return new Store(db, ':memory:')
}

describe('Store', () => {
  test('删除文件夹时其下的文档一并删除', () => {
    const store = freshStore()
    const folder = store.createDoc({ title: '新文件夹', kind: 'folder' })
    const child = store.createDoc({ title: '子文档', kind: 'doc', parentId: folder.id })
    const grandchild = store.createDoc({ title: '孙文档', kind: 'doc', parentId: child.id })

    const removed = store.removeDoc(folder.id)

    assert.deepEqual(new Set(removed), new Set([folder.id, child.id, grandchild.id]))
    const remaining = store.snapshot().documents.map((doc) => doc.id)
    assert.ok(!remaining.includes(folder.id))
    assert.ok(!remaining.includes(child.id))
    assert.ok(!remaining.includes(grandchild.id))
  })
})
