import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { alignModules } from '../src/shell/align.ts'

const KNOWN = ['overview', 'crm', 'docs', 'settings']

describe('alignModules', () => {
  test('丢掉已经不存在的 id，补上清单里新增的 id', () => {
    const next = alignModules({ order: ['overview', 'gone', 'docs'], disabled: [] }, KNOWN)

    assert.deepEqual(next.order, ['overview', 'docs', 'crm', 'settings'])
  })

  test('overview 固定最前、settings 固定最后，中间保持原相对顺序', () => {
    const next = alignModules(
      { order: ['settings', 'crm', 'overview', 'docs'], disabled: [] },
      KNOWN,
    )

    assert.deepEqual(next.order, ['overview', 'crm', 'docs', 'settings'])
  })

  test('禁用清单里已不存在的模块也被清掉', () => {
    const next = alignModules({ order: KNOWN, disabled: ['gone', 'docs'] }, KNOWN)

    assert.deepEqual(next.disabled, ['docs'])
  })

  test('空顺序时按清单补齐，而不是永远空着', () => {
    const next = alignModules({ order: [], disabled: [] }, KNOWN)

    assert.deepEqual(next.order, ['overview', 'crm', 'docs', 'settings'])
  })
})
