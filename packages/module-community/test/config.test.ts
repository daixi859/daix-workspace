import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { openWorkbenchDb, type Migration } from '@workbench/host/db'
import type { Emit } from '@workbench/host/emit'
import { CommunityService, type CommunityCapabilities } from '../src/host/community.service.ts'
import { COMMUNITY_DDL } from '../src/host/community-schema.ts'

const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE app_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      ${COMMUNITY_DDL}
    `,
  },
]

/** 假的加密：加前缀，用来验证 Cookie 落库前确实过了加密这一步。 */
const fakeCrypto: CommunityCapabilities = {
  async encryptSecret(plain) {
    return 'enc:' + plain
  },
  async decryptSecret(cipher) {
    return cipher.startsWith('enc:') ? cipher.slice(4) : ''
  },
  async openPdfPreview() {
    throw new Error('这个用例不该下载 PDF')
  },
}

const noopEmit: Emit = () => {}

function freshService(): CommunityService {
  const db = openWorkbenchDb(':memory:', MIGRATIONS)
  return new CommunityService(noopEmit, db, fakeCrypto)
}

describe('CommunityService 配置', () => {
  test('Cookie 经注入的加密能力落库，不存明文', async () => {
    const service = freshService()
    const saved = await service.saveConfig({
      appId: 'app-1',
      communityId: 'c-1',
      cookie: 'session=secret',
    })

    assert.ok(saved.ok, '保存应当成功')
    // 读回来只有「有没有 Cookie」，没有 Cookie 本体
    assert.equal(saved.data?.hasCookie, true)
    assert.ok(!JSON.stringify(saved).includes('secret'))
  })

  test('Cookie 传空串时保留已保存的那份', async () => {
    const service = freshService()
    await service.saveConfig({ appId: 'app-1', communityId: 'c-1', cookie: 'first' })
    const second = await service.saveConfig({ appId: 'app-1', communityId: 'c-1', cookie: '' })

    assert.ok(second.ok, '第二次保存应当成功')
    assert.equal(second.data?.hasCookie, true)
  })

  test('缺 APP_ID 或社群 ID 时走结果信封报错，不抛到调用方', async () => {
    const service = freshService()
    const result = await service.saveConfig({ appId: '', communityId: 'c-1', cookie: 'x' })

    assert.equal(result.ok, false)
    assert.match(result.message ?? '', /APP_ID/)
  })
})
