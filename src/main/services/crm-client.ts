/** CRM 主进程 HTTP 客户端：持有登录态、自动登录与令牌轮换；令牌不出主进程。 */
import { getCrmAccount } from './crm-credentials'
import { decryptByAES, encryptByAES } from './crm-crypto'

const BASE_URL = 'https://crm.hustcad.com'
const LOGIN_URL = '/rest/userService/v1/user/userLoginPlm'
const TIMEOUT_MS = 20000

interface CrmUserInfo {
  userOid?: string
  userName?: string
  userFullName?: string
}

interface CrmSessionState {
  authorization: string
  sub: string
  userInfo: CrmUserInfo | null
}

const session: CrmSessionState = { authorization: '', sub: '', userInfo: null }

/** 结构化的 CRM 错误：unauthenticated 表示要重新登录，needsSetup 表示还没配置账号。 */
export class CrmError extends Error {
  readonly unauthenticated: boolean
  readonly needsSetup: boolean

  constructor(
    message: string,
    options: { unauthenticated?: boolean; needsSetup?: boolean } = {},
  ) {
    super(message)
    this.name = 'CrmError'
    this.unauthenticated = options.unauthenticated === true
    this.needsSetup = options.needsSetup === true
  }
}

export function crmSessionState(): CrmSessionState {
  return { ...session }
}

export function clearCrmSession(): void {
  session.authorization = ''
  session.sub = ''
  session.userInfo = null
}

export function hasActiveCrmSession(): boolean {
  return Boolean(session.authorization)
}

function parseUserInfo(encrypted: string): CrmUserInfo | null {
  try {
    const parsed = JSON.parse(decryptByAES(encrypted)) as CrmUserInfo
    return parsed ?? null
  } catch {
    return null
  }
}

async function doLogin(): Promise<void> {
  const credentials = await getCrmAccount()
  if (!credentials) {
    throw new CrmError('请先在设置中保存 CRM 账号和密码', {
      needsSetup: true,
      unauthenticated: true,
    })
  }
  // 服务端防重复提交会拦下并发登录，按 2s / 4s 退避重试；其余失败直接抛出，避免反复试错锁号
  for (let attempt = 1; attempt <= 3; attempt++) {
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, (attempt - 1) * 2000))
    const res = await fetch(BASE_URL + LOGIN_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json, text/plain, */*',
        'content-type': 'application/json',
        requestbybrowser: 'Y',
      },
      body: JSON.stringify({
        name: credentials.account,
        password: encryptByAES(credentials.password),
        appID: 'Chrome(' + String(process.versions.chrome || 'Electron') + ')',
        passwordFlag: '1',
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null
    const succeeded =
      json !== null &&
      (json.result === 'SUCCESS' || json.success === true) &&
      typeof json.data === 'string'
    if (!res.ok || !succeeded) {
      const message =
        json && typeof json.message === 'string'
          ? json.message
          : json && typeof json.msg === 'string'
            ? json.msg
            : 'HTTP ' + String(res.status)
      if (!message.includes('重复提交') || attempt === 3) {
        throw new CrmError('CRM 登录失败：' + message, { unauthenticated: true })
      }
      continue
    }
    session.authorization = res.headers.get('authorization') ?? ''
    session.sub = res.headers.get('sub') ?? ''
    session.userInfo = parseUserInfo(String(json.data))
    return
  }
  throw new CrmError('CRM 登录失败：请勿重复提交', { unauthenticated: true })
}

export async function ensureCrmLogin(): Promise<void> {
  if (hasActiveCrmSession()) return
  await doLogin()
}

interface AttemptOutcome<T> {
  unauthenticated: boolean
  data?: T
}

function extractData<T>(json: Record<string, unknown> | null): T {
  if (!json) return undefined as T
  if (json.success === true || json.result === 'SUCCESS') return (json.data ?? null) as T
  return (('data' in json ? json.data : json) ?? null) as T
}

async function attemptRequest<T>(
  method: 'GET' | 'POST',
  url: string,
  data?: unknown,
): Promise<AttemptOutcome<T>> {
  const headers: Record<string, string> = {
    accept: 'application/json, text/plain, */*',
    'accept-language': 'zh-CN',
    'content-type': 'application/json;charset=utf-8',
    requestbybrowser: 'Y',
    w3Auth: 'N',
  }
  if (session.authorization) headers.authorization = session.authorization
  if (session.sub) headers.sub = session.sub
  if (session.userInfo?.userOid) headers.userID = session.userInfo.userOid
  const init: RequestInit = { method, headers, signal: AbortSignal.timeout(TIMEOUT_MS) }
  if (method === 'POST') init.body = JSON.stringify(data ?? {})
  const res = await fetch(BASE_URL + url, init)
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null
  const code = typeof json?.code === 'number' ? json.code : null
  if (res.status === 401 || res.status === 403 || code === -1 || code === -2) {
    return { unauthenticated: true }
  }
  // CRM 会在响应头里下发新令牌，收到就换上
  const rotated = res.headers.get('authorization')
  if (rotated) session.authorization = rotated
  const rotatedSub = res.headers.get('sub')
  if (rotatedSub) session.sub = rotatedSub
  if (!res.ok) throw new CrmError('CRM 请求失败：HTTP ' + String(res.status))
  const message = json && typeof json.message === 'string' ? json.message : ''
  if (json?.success === false) throw new CrmError(message || 'CRM 请求失败')
  if (typeof json?.result === 'string' && json.result !== 'SUCCESS' && json.success !== true) {
    throw new CrmError(message || String(json.result))
  }
  return { unauthenticated: false, data: extractData<T>(json) }
}

export async function crmRequest<T>(method: 'GET' | 'POST', url: string, data?: unknown): Promise<T> {
  await ensureCrmLogin()
  let outcome = await attemptRequest<T>(method, url, data)
  if (outcome.unauthenticated) {
    clearCrmSession()
    await doLogin()
    outcome = await attemptRequest<T>(method, url, data)
    if (outcome.unauthenticated) {
      throw new CrmError('CRM 登录态已失效，请重新登录', { unauthenticated: true })
    }
  }
  return outcome.data as T
}
