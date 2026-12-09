/** CRM 集成凭证：safeStorage 加密后存 workbench.db 的 app_kv，密码不出主进程。 */
import { kvGet, kvSet } from '../db'
import { decryptSecret, encryptSecret } from './secrets'

interface StoredCredentials {
  version: 1
  crmAccount: string
  /** safeStorage 密文的 base64；plain: 前缀表示加密不可用时的兜底。 */
  crmPasswordEnc: string
  dingtalkMcpUrl: string
}

const KEY = 'crm-credentials'

function loadStored(): StoredCredentials {
  const raw = kvGet(KEY)
  if (raw === null) return { version: 1, crmAccount: '', crmPasswordEnc: '', dingtalkMcpUrl: '' }
  try {
    const parsed = JSON.parse(raw) as Partial<StoredCredentials>
    return {
      version: 1,
      crmAccount: typeof parsed.crmAccount === 'string' ? parsed.crmAccount : '',
      crmPasswordEnc: typeof parsed.crmPasswordEnc === 'string' ? parsed.crmPasswordEnc : '',
      dingtalkMcpUrl: typeof parsed.dingtalkMcpUrl === 'string' ? parsed.dingtalkMcpUrl : '',
    }
  } catch {
    return { version: 1, crmAccount: '', crmPasswordEnc: '', dingtalkMcpUrl: '' }
  }
}

function persist(stored: StoredCredentials): void {
  kvSet(KEY, JSON.stringify(stored))
}

/** 保存集成配置；密码传空串表示保留已保存的密码。 */
export async function saveCredentials(input: {
  crmAccount: string
  crmPassword: string
  dingtalkMcpUrl: string
}): Promise<void> {
  const stored = loadStored()
  // 账号留空表示沿用已保存的账号（与密码同理），否则只改 MCP 地址也会把账号清掉
  if (input.crmAccount.trim()) stored.crmAccount = input.crmAccount.trim()
  if (input.crmPassword) stored.crmPasswordEnc = await encryptSecret(input.crmPassword)
  if (!stored.crmAccount) stored.crmPasswordEnc = ''
  stored.dingtalkMcpUrl = input.dingtalkMcpUrl.trim()
  persist(stored)
}

/** 读取 CRM 账号密码；账号或密码缺失时返回 null。 */
export async function getCrmAccount(): Promise<{ account: string; password: string } | null> {
  const stored = loadStored()
  if (!stored.crmAccount) return null
  const password = await decryptSecret(stored.crmPasswordEnc)
  if (!password) return null
  return { account: stored.crmAccount, password }
}

export function getDingtalkMcpUrl(): string {
  return loadStored().dingtalkMcpUrl
}

export function credentialsStatus(): {
  hasCredentials: boolean
  hasDingtalkMcpUrl: boolean
  crmAccountMasked: string
  crmAccount: string
  dingtalkMcpUrl: string
} {
  const stored = loadStored()
  return {
    hasCredentials: Boolean(stored.crmAccount) && Boolean(stored.crmPasswordEnc),
    hasDingtalkMcpUrl: Boolean(stored.dingtalkMcpUrl),
    crmAccountMasked: stored.crmAccount ? stored.crmAccount.slice(0, 2) + '***' : '',
    crmAccount: stored.crmAccount,
    dingtalkMcpUrl: stored.dingtalkMcpUrl,
  }
}
