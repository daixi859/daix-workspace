/** 社群集成配置：APP_ID、社群 ID 与 Cookie（加密）存 workbench.db 的 app_kv；Cookie 不出主进程。 */
import type { CommunityConfigInfo, CommunityConfigInput } from '@shared/types'
import { kvGet, kvSet } from '../db'
import { textValue } from './day'
import { decryptSecret, encryptSecret } from './secrets'

interface Stored {
  version: 1
  appId: string
  communityId: string
  /** 密文；空串表示还没保存。 */
  cookieEnc: string
}

const KEY = 'community.config'
const EMPTY: Stored = { version: 1, appId: '', communityId: '', cookieEnc: '' }

/** 拉取用的完整配置（Cookie 已解密），只在主进程内流转。 */
export interface Session {
  appId: string
  communityId: string
  cookie: string
}

function loadStored(): Stored {
  const raw = kvGet(KEY)
  if (raw === null) return { ...EMPTY }
  try {
    const parsed = JSON.parse(raw) as Partial<Stored>
    return {
      version: 1,
      appId: typeof parsed.appId === 'string' ? parsed.appId : '',
      communityId: typeof parsed.communityId === 'string' ? parsed.communityId : '',
      cookieEnc: typeof parsed.cookieEnc === 'string' ? parsed.cookieEnc : '',
    }
  } catch {
    return { ...EMPTY }
  }
}

export function configInfo(): CommunityConfigInfo {
  const stored = loadStored()
  return {
    appId: stored.appId,
    communityId: stored.communityId,
    hasCookie: stored.cookieEnc !== '',
  }
}

/** 拉取用的完整配置；任一项缺失返回 null。 */
export async function getConfig(): Promise<Session | null> {
  const stored = loadStored()
  if (!stored.appId || !stored.communityId || !stored.cookieEnc) return null
  const cookie = await decryptSecret(stored.cookieEnc)
  return cookie ? { appId: stored.appId, communityId: stored.communityId, cookie } : null
}

/** 保存配置；Cookie 传空串表示保留已保存的。 */
export async function saveConfig(input: unknown): Promise<CommunityConfigInfo> {
  const raw = (input ?? {}) as Partial<CommunityConfigInput>
  const stored = loadStored()
  stored.appId = textValue(raw.appId).trim()
  stored.communityId = textValue(raw.communityId).trim()
  if (!stored.appId || !stored.communityId) throw new Error('APP_ID 与社群 ID 不能为空')
  const cookie = textValue(raw.cookie).trim()
  if (cookie) stored.cookieEnc = await encryptSecret(cookie)
  kvSet(KEY, JSON.stringify(stored))
  return configInfo()
}
