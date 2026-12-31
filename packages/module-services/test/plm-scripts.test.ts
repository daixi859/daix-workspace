import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { frontendBuildCmd } from '../src/host/plm-scripts.ts'

describe('前端服务编译命令', () => {
  test('有同名模块脚本 build:<服务名> 就只编该模块', () => {
    const scripts = {
      'serve:common': 'node serve.js',
      'build:common': 'node build.js',
      build: 'node all.js',
    }
    assert.equal(frontendBuildCmd(scripts, 'common'), 'npm run build:common')
  })

  test('没有模块脚本时回退整个项目的 build', () => {
    assert.equal(frontendBuildCmd({ build: 'node build.js' }, 'cae'), 'npm run build')
  })

  test('两种脚本都没有就没有编译按钮；非字符串脚本不算', () => {
    assert.equal(frontendBuildCmd({ 'serve:web': 'x' }, 'web'), undefined)
    assert.equal(frontendBuildCmd({ build: 123 }, 'web'), undefined)
  })
})
