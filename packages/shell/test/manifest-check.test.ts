import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { assertManifests } from '../src/shell/manifest-check.ts'
import type { ModuleManifest } from '../src/shell/types.ts'

/** 清单只要求 icon 是个组件；校验逻辑不关心它长什么样，用空对象即可。 */
const ICON = {} as ModuleManifest['icon']

function manifest(id: string, options: Partial<ModuleManifest> = {}): ModuleManifest {
  return {
    id,
    title: id,
    icon: ICON,
    routes: [{ path: '/' + id, name: id, component: {} as never }],
    ...options,
  }
}

describe('assertManifests', () => {
  test('缺 locked 模块时启动即抛错', () => {
    assert.throws(
      () => assertManifests([manifest('overview', { locked: true })]),
      /settings/,
    )
  })

  test('locked 模块没有声明 locked 时抛错', () => {
    const list = [
      manifest('overview'),
      manifest('settings', { locked: true }),
    ]
    assert.throws(() => assertManifests(list), /overview.*locked/)
  })

  test('id 重复时抛错', () => {
    const list = [
      manifest('overview', { locked: true }),
      manifest('settings', { locked: true }),
      manifest('docs'),
      manifest('docs'),
    ]
    assert.throws(() => assertManifests(list), /重复/)
  })

  test('路由首段与模块 id 不一致时抛错', () => {
    const list = [
      manifest('overview', { locked: true }),
      manifest('settings', { locked: true }),
      { ...manifest('docs'), routes: [{ path: '/wrong', name: 'docs', component: {} as never }] },
    ]
    assert.throws(() => assertManifests(list), /\/docs/)
  })

  test('合规清单登记成功，locked 模块可查', () => {
    const list = [
      manifest('overview', { locked: true }),
      manifest('settings', { locked: true }),
      manifest('docs'),
    ]
    assert.doesNotThrow(() => assertManifests(list))
  })
})
