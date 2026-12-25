import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { sanitizeModules } from '../src/appearance.ts'

describe('sanitizeModules', () => {
  test('overview 与 settings 不能被禁用', () => {
    const state = sanitizeModules({ order: [], disabled: ['overview', 'settings', 'crm'] })

    assert.deepEqual(state.disabled, ['crm'])
  })

  test('脏值与非字符串被丢掉，重复项只留一个', () => {
    const state = sanitizeModules({
      order: ['crm', 42, null, '', 'crm', 'docs'],
      disabled: ['docs', {}, 'docs'],
    })

    assert.deepEqual(state.order, ['overview', 'crm', 'docs', 'settings'])
    assert.deepEqual(state.disabled, ['docs'])
  })

  test('不是对象时退回空顺序而不是抛错', () => {
    assert.deepEqual(sanitizeModules(null).order, [])
    assert.deepEqual(sanitizeModules('nonsense').disabled, [])
  })
})
