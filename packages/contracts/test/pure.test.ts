import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { Doc } from '../src/types.ts'
import { collectSubtree } from '../src/tree.ts'
import { channel, eventChannel, isEvent } from '../src/ipc.ts'
import { findProgressive, mergeLog, MAX_LOGS } from '../src/log.ts'
import { originOf } from '../src/proxy.ts'
import { parsePathList } from '../src/plm-paths.ts'

function doc(id: string, parentId: string | null): Doc {
  return {
    id,
    title: id,
    parentId,
    kind: 'doc',
    content: '',
    tagIds: [],
    createdAt: '',
    updatedAt: '',
    order: 0,
  }
}

describe('collectSubtree', () => {
  test('收集整棵子树（含自身），深层的也收', () => {
    const docs = [doc('a', null), doc('b', 'a'), doc('c', 'b'), doc('x', null)]

    assert.deepEqual(new Set(collectSubtree(docs, 'a')), new Set(['a', 'b', 'c']))
  })
})

describe('IPC 通道规则', () => {
  test('通道名由命名空间与方法名现算，大写边界转 kebab', () => {
    assert.equal(channel('documents', 'create'), 'documents:create')
    assert.equal(channel('crm', 'setCredentials'), 'crm:set-credentials')
  })

  test('onXxx 是订阅事件，通道带 event 段', () => {
    assert.equal(isEvent('onLog'), true)
    assert.equal(isEvent('create'), false)
    // on 后面必须跟大写字母，否则只是普通方法
    assert.equal(isEvent('only'), false)
    assert.equal(eventChannel('services', 'log'), 'services:event:log')
  })
})

describe('日志环形缓冲', () => {
  const line = (text: string, progressive = false) => ({ text, progressive })

  test('进度行就地替换最近一条进度行，普通行照常追加', () => {
    const list = [line('a'), line('p1', true)]
    mergeLog(list, line('p2', true), true)
    assert.deepEqual(
      list.map((item) => item.text),
      ['a', 'p2'],
    )

    mergeLog(list, line('b'), false)
    assert.deepEqual(
      list.map((item) => item.text),
      ['a', 'p2', 'b'],
    )
  })

  test('超过上限时从头截断，保留最新的', () => {
    const full: ReturnType<typeof line>[] = []
    for (let i = 0; i < MAX_LOGS; i++) full.push(line(String(i)))
    mergeLog(full, line('new'), false)

    assert.equal(full.length, MAX_LOGS)
    assert.equal(full.at(-1)?.text, 'new')
    assert.equal(full[0]?.text, '1')
  })

  test('没有进度行时 findProgressive 返回 -1', () => {
    assert.equal(findProgressive([line('a'), line('b')]), -1)
    assert.equal(findProgressive([line('a'), line('p', true)]), 1)
  })
})

describe('代理条目', () => {
  test('originOf 取 scheme://host:port，路径与查询丢掉', () => {
    assert.equal(originOf('https://api.example.com:8080/a/b?c=1'), 'https://api.example.com:8080')
    assert.equal(originOf('https://api.example.com'), 'https://api.example.com')
  })

  test('不是绝对 URL 时返回 null', () => {
    assert.equal(originOf('/relative/path'), null)
    assert.equal(originOf(''), null)
  })
})

describe('parsePathList', () => {
  test('按行 / 逗号 / 分号切分，去空白、丢掉空行、反斜杠统一成正斜杠', () => {
    assert.deepEqual(parsePathList('D:\\plm\\v20\n\n  E:\\other  \n'), ['D:/plm/v20', 'E:/other'])
    assert.deepEqual(parsePathList('a;b,c'), ['a', 'b', 'c'])
  })

  test('重复项丢掉，最多 20 条', () => {
    assert.deepEqual(parsePathList('a\na\nb'), ['a', 'b'])

    const many = Array.from({ length: 25 }, (_, i) => 'p' + i).join('\n')
    assert.equal(parsePathList(many).length, 20)
  })

  test('不是字符串也不是数组时返回空表', () => {
    assert.deepEqual(parsePathList(null), [])
  })
})
