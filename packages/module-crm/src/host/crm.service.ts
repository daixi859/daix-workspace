import type { WorkbenchDb } from '@workbench/host/db'
import { createCipheriv, createDecipheriv } from 'node:crypto'
import { IpcError, opResult } from '@workbench/host/result'
import type {
  CrmCredentialsInput,
  OpResult,
  CrmSessionInfo,
  CrmTask,
  IterationPeriod,
  FillHoursInput,
  FillHoursResult,
  FillHoursResultItem,
  UnsubmittedInfo,
  WeekHoursInfo,
  WorkHourTask,
  HoursPeriod,
  OvertimeDay,
  OvertimeStatus,
  OvertimeSummary,
} from '@workbench/contracts/types'
import { PLAN_TASK_OTYPE } from '@workbench/contracts/types'
import { numValue, textValue } from '@workbench/host/json'
import { parseDay, toIsoDay, todayIso } from '@workbench/contracts/date'

/** CRM 集成凭证：safeStorage 加密后存 workbench.db 的 app_kv，密码不出主进程。 */

interface StoredCredentials {
  version: 1
  crmAccount: string
  /** safeStorage 密文的 base64；plain: 前缀表示加密不可用时的兜底。 */
  crmPasswordEnc: string
  dingtalkMcpUrl: string
}

const CREDENTIALS_KEY = 'crm-credentials'

function loadStored(db: WorkbenchDb): StoredCredentials {
  const raw = db.kvGet(CREDENTIALS_KEY)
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

/**
 * 需要 electron 的能力由组合根注入，本包不 import electron（ADR 0012、0011）。
 * 密码用 safeStorage 加密后落 app_kv，只有应用侧能做。
 */
export interface CrmCapabilities {
  encryptSecret(plain: string): Promise<string>
  decryptSecret(cipher: string): Promise<string>
}

/**
 * 密码解密要用 safeStorage，而调用链（crmRequest → doLogin → getCrmAccount）很深，
 * 逐层传参会淹没业务逻辑。按 ADR 0005 的模块级单例习惯，组合根建服务时设一次。
 */
let injectedCapabilities: CrmCapabilities | null = null

function capabilities(): CrmCapabilities {
  if (!injectedCapabilities) throw new Error('CRM 能力未注入：组合根要先创建 CrmService')
  return injectedCapabilities
}

function persist(db: WorkbenchDb, stored: StoredCredentials): void {
  db.kvSet(CREDENTIALS_KEY, JSON.stringify(stored))
}

/** 保存集成配置；密码传空串表示保留已保存的密码。 */
async function saveCredentials(db: WorkbenchDb, input: CrmCredentialsInput): Promise<void> {
  const stored = loadStored(db)
  // 账号留空表示沿用已保存的账号（与密码同理），否则只改 MCP 地址也会把账号清掉
  if (input.crmAccount.trim()) stored.crmAccount = input.crmAccount.trim()
  if (input.crmPassword) stored.crmPasswordEnc = await capabilities().encryptSecret(input.crmPassword)
  if (!stored.crmAccount) stored.crmPasswordEnc = ''
  stored.dingtalkMcpUrl = input.dingtalkMcpUrl.trim()
  persist(db, stored)
}

/** 读取 CRM 账号密码；账号或密码缺失时返回 null。 */
async function getCrmAccount(
  db: WorkbenchDb,
): Promise<{ account: string; password: string } | null> {
  const stored = loadStored(db)
  if (!stored.crmAccount) return null
  const password = await capabilities().decryptSecret(stored.crmPasswordEnc)
  if (!password) return null
  return { account: stored.crmAccount, password }
}

function getDingtalkMcpUrl(db: WorkbenchDb): string {
  return loadStored(db).dingtalkMcpUrl
}

function credentialsStatus(db: WorkbenchDb): {
  hasCredentials: boolean
  hasDingtalkMcpUrl: boolean
  crmAccountMasked: string
  crmAccount: string
  dingtalkMcpUrl: string
} {
  const stored = loadStored(db)
  return {
    hasCredentials: Boolean(stored.crmAccount) && Boolean(stored.crmPasswordEnc),
    hasDingtalkMcpUrl: Boolean(stored.dingtalkMcpUrl),
    crmAccountMasked: stored.crmAccount ? stored.crmAccount.slice(0, 2) + '***' : '',
    crmAccount: stored.crmAccount,
    dingtalkMcpUrl: stored.dingtalkMcpUrl,
  }
}

/** CRM 登录报文的 AES 加解密，与 CRM 前端 tools.js 的实现保持一致。 */

// 固定密钥：key = base64("hYwy5Fs0neRUuM1Pf+/NjQ==") 的 ASCII 字节
const AES_KEY = Buffer.from(
  Buffer.from('hYwy5Fs0neRUuM1Pf+/NjQ==', 'ascii').toString('base64'),
  'ascii',
)
const IV = Buffer.from('1234567890abcdef', 'ascii')

/** 密码加密：AES-256-CBC/PKCS7 → base64 → 再 base64。 */
function encryptByAES(plain: string): string {
  const cipher = createCipheriv('aes-256-cbc', AES_KEY, IV)
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return Buffer.from(enc.toString('base64'), 'ascii').toString('base64')
}

/** 登录响应解密：外层 base64 → 内层 base64 → AES 解密出用户 JSON。 */
function decryptByAES(wire: string): string {
  const inner = Buffer.from(wire, 'base64').toString('utf8')
  const decipher = createDecipheriv('aes-256-cbc', AES_KEY, IV)
  return Buffer.concat([decipher.update(Buffer.from(inner, 'base64')), decipher.final()]).toString(
    'utf8',
  )
}

/** CRM 主进程 HTTP 客户端：持有登录态、自动登录与令牌轮换；令牌不出主进程。 */

const BASE_URL = 'https://crm.hustcad.com'
const LOGIN_URL = '/rest/userService/v1/user/userLoginPlm'
const HTTP_TIMEOUT_MS = 20000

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

function crmSessionState(): CrmSessionState {
  return { ...session }
}

function clearCrmSession(): void {
  session.authorization = ''
  session.sub = ''
  session.userInfo = null
}

function hasActiveCrmSession(): boolean {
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

async function doLogin(db: WorkbenchDb): Promise<void> {
  const credentials = await getCrmAccount(db)
  if (!credentials) {
    throw new IpcError('请先在设置中保存 CRM 账号和密码', {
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
      signal: AbortSignal.timeout(HTTP_TIMEOUT_MS),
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
        throw new IpcError('CRM 登录失败：' + message, { unauthenticated: true })
      }
      continue
    }
    session.authorization = res.headers.get('authorization') ?? ''
    session.sub = res.headers.get('sub') ?? ''
    session.userInfo = parseUserInfo(String(json.data))
    return
  }
  throw new IpcError('CRM 登录失败：请勿重复提交', { unauthenticated: true })
}

async function ensureCrmLogin(db: WorkbenchDb): Promise<void> {
  if (hasActiveCrmSession()) return
  await doLogin(db)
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
  const init: RequestInit = { method, headers, signal: AbortSignal.timeout(HTTP_TIMEOUT_MS) }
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
  if (!res.ok) throw new IpcError('CRM 请求失败：HTTP ' + String(res.status))
  const message = json && typeof json.message === 'string' ? json.message : ''
  if (json?.success === false) throw new IpcError(message || 'CRM 请求失败')
  if (typeof json?.result === 'string' && json.result !== 'SUCCESS' && json.success !== true) {
    throw new IpcError(message || String(json.result))
  }
  return { unauthenticated: false, data: extractData<T>(json) }
}

async function crmRequest<T>(
  db: WorkbenchDb,
  method: 'GET' | 'POST',
  url: string,
  data?: unknown,
): Promise<T> {
  await ensureCrmLogin(db)
  let outcome = await attemptRequest<T>(method, url, data)
  if (outcome.unauthenticated) {
    clearCrmSession()
    await doLogin(db)
    outcome = await attemptRequest<T>(method, url, data)
    if (outcome.unauthenticated) {
      throw new IpcError('CRM 登录态已失效，请重新登录', { unauthenticated: true })
    }
  }
  return outcome.data as T
}

/** CRM 迭代任务：计划开始时间落在迭代周期（每月 21 日 ~ 次月 20 日）内的「我的」任务。 */

const PLAN_NODE_TYPE = 'ty.inteplm.ipd.CTyPlanNode'
const TASK_TYPE = 'ty.inteplm.ipd.CTyPlanTask'
const TASK_TYPES = [PLAN_NODE_TYPE, TASK_TYPE]

interface TypeInfo {
  typeOid: string
  typeInthid: string
  otype: string
  name: string
  displayName: string
}

interface RawTaskRow {
  oid?: unknown
  otype?: unknown
  name?: unknown
  lifecyclestagekeyName?: unknown
  estimatestartdate?: unknown
  estimateenddate?: unknown
  estimatehour?: unknown
  actualhour?: unknown
  extAttrMapForSearch?: {
    projectOrRequirementRef?: {
      oid?: unknown
      otype?: unknown
      objectNumber?: unknown
      name?: unknown
    }
  } | null
}

async function getTypeList(db: WorkbenchDb, types: readonly string[]): Promise<TypeInfo[]> {
  // 类型接口返回的原始字段是 inthid / oid，查询接口要的是 typeInthid / typeOid，必须显式改名
  const map = await crmRequest<
    Record<
      string,
      { oid?: unknown; inthid?: unknown; otype?: unknown; name?: unknown; displayName?: unknown }
    >
  >(db, 'POST', '/basic/rest/v1/type/batchQueryTypeByTypeDefName', types)
  const list: TypeInfo[] = []
  if (map === null || typeof map !== 'object') return list
  for (const key of types) {
    const raw = map[key]
    if (!raw) continue
    const typeInthid = textValue(raw.inthid)
    const typeOid = textValue(raw.oid)
    if (!typeInthid || !typeOid) continue
    list.push({
      typeOid,
      typeInthid,
      otype: textValue(raw.otype),
      name: textValue(raw.name),
      displayName: textValue(raw.displayName),
    })
  }
  return list
}

async function fetchIterationTasks(db: WorkbenchDb, period: IterationPeriod): Promise<CrmTask[]> {
  const typeList = await getTypeList(db, TASK_TYPES)
  if (typeList.length === 0) throw new IpcError('未取到任务类型元数据，无法查询迭代任务')
  // 条件里只用「任务」类型；万一它缺失，退回全部类型而不是退化成空列表
  const taskOnly = typeList.filter((item) => item.typeInthid === TASK_TYPE)
  const taskTypeList = taskOnly.length > 0 ? taskOnly : typeList
  const condition = {
    keyDate: Date.now(),
    propertyName: 'startDate',
    symbol: '=',
    symbolList: [
      { label: '时间范围', value: '=' },
      { label: '天数范围', value: 'day' },
    ],
    startTime: period.startTime,
    endTime: period.endTime,
    constraintInfo: {
      displayName: '计划开始时间',
      propertyType: 'Time',
      propertyName: 'startDate',
      typeNames: '任务',
      typeList: taskTypeList,
      selectType: '',
      ignoreCase: false,
      referenceType: [],
      foreignType: '',
      empty: true,
      classification: false,
      iba: false,
    },
    displayValueName: '',
    copyPropertyName: 'startDate',
    attrDefOid: '',
    propertyType: 'Time',
    multivalued: false,
    showSymbol: true,
    typeList: taskTypeList,
    ibaDefOid: '',
    ibaDefOtype: '',
    attrDefOtype: '',
    classificationOid: '',
    ignoreCase: '',
  }
  const result = await crmRequest<{ list?: RawTaskRow[] } | null>(
    db,
    'POST',
    '/ipd/rest/v1/plantask/queryMyOwnerPlanTask',
    {
      pageNum: 1,
      pageSize: 99999999,
      sorts: {},
      conditionGroups: [{ conditionJoint: 'or', conditions: [condition] }],
      conditionJoint: 'and',
      typeList,
      needEmptyCondition: true,
    },
  )
  const rows = result?.list ?? []
  const today = todayIso()
  const tasks = rows.map((row) => {
    const ref = row.extAttrMapForSearch?.projectOrRequirementRef
    const planStart = textValue(row.estimatestartdate).slice(0, 10)
    const planEnd = textValue(row.estimateenddate).slice(0, 10)
    const lifecycle = textValue(row.lifecyclestagekeyName) || '未完成'
    return {
      oid: textValue(row.oid),
      otype: textValue(row.otype) || 'ty.inteplm.ipd.CTyPlanTask',
      objectNumber: textValue(ref?.objectNumber),
      name: textValue(ref?.name) || textValue(row.name),
      refOid: textValue(ref?.oid),
      refOtype: textValue(ref?.otype),
      refName: textValue(ref?.name),
      lifecycle,
      done: lifecycle === '已完成',
      planStart,
      planEnd,
      current: Boolean(planStart && planEnd && today >= planStart && today <= planEnd),
      estimatehour: numValue(row.estimatehour),
      actualhour: numValue(row.actualhour),
    }
  })
  // 未完成置顶，进行中再置前，其余按编号排
  return tasks.sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      Number(b.current) - Number(a.current) ||
      a.objectNumber.localeCompare(b.objectNumber),
  )
}

/** CRM 工时登记：周登记单的查询与写入。 */

const REGISTER_TYPE = { typeInthid: 'ty.inteplm.ipd.CTyWorkHourRegister', displayName: '工时登记' }
const TASK_OTYPE = PLAN_TASK_OTYPE
const REQUIREMENT_OTYPE = 'ty.inteplm.requirement.CTyRequirementMaster'

interface RawWeekGroup {
  oid?: unknown
  name?: unknown
  identifierDisplayName?: unknown
  workHourTaskDetails?: RawTaskLine[] | null
}

interface RawTaskLine {
  oid?: unknown
  otype?: unknown
  name?: unknown
  scheduleStartDate?: unknown
  scheduleFinishDate?: unknown
  estimateHour?: unknown
  registerHourSum?: unknown
  registerHour?: unknown
  taskHourOid?: unknown
  taskHourOtype?: unknown
  batchOid?: unknown
  completionrate?: unknown
  taskState?: unknown
  parentOid?: unknown
  parentName?: unknown
}

type RegisterLine = RawTaskLine & { oid: string }

interface TaskPayload {
  oid: string
  otype: string
  name: string
  parentOid: string
  parentName: string
  scheduleStartDate: string
  scheduleFinishDate: string
  estimateHour: number
  registerHourSum: number
  taskHourOid: string | null
  taskHourOtype: string | null
  batchOid: string | null
  completionrate: number
}

interface RegisterRow {
  oid: string
  workTime: string
  workContent: string
}

function mapTaskLine(line: RawTaskLine, group: RawWeekGroup | null): WorkHourTask {
  return {
    oid: textValue(line.oid),
    name: textValue(line.name),
    parentOid: textValue(line.parentOid) || textValue(group?.oid),
    parentName: textValue(line.parentName) || textValue(group?.name),
    number: textValue(group?.identifierDisplayName).split(',')[0] ?? '',
    scheduleStartDate: textValue(line.scheduleStartDate),
    scheduleFinishDate: textValue(line.scheduleFinishDate),
    estimateHour: numValue(line.estimateHour),
    registerHourSum: numValue(line.registerHourSum),
    registerHour: numValue(line.registerHour),
    completionrate: numValue(line.completionrate),
    taskState: textValue(line.taskState),
  }
}

/**
 * 查周登记单列表（workTime 形如 2026-12-07~2026-12-13），避免重复建单。
 * 先按区间精确匹配；匹配不到时容忍首日相差一天，防止 CRM 用周日起点之类的写法时
 * 明明有单却认不出来，进而又建一张，让「替换」退化成「新增」。
 */
async function findWeekRegister(
  db: WorkbenchDb,
  startDay: string,
  endDay: string,
): Promise<RegisterRow | null> {
  const want = startDay + '~' + endDay
  const startMs = parseDay(startDay).getTime()
  // 列表按时间倒序，翻两页足以覆盖近两年的周登记单
  for (const pageNum of [1, 2]) {
    const json = await crmRequest<{ list?: Array<Record<string, unknown>> | null }>(
      db,
      'POST',
      '/ipd/rest/v1/workHour/getWorkHourRegisterList',
      { pageNum, pageSize: 100, typeList: [REGISTER_TYPE] },
    )
    const list = json?.list ?? []
    let match = list.find((item) => textValue(item.workTime) === want)
    if (!match) {
      match = list.find((item) => {
        const start = textValue(item.workTime).split('~')[0]
        if (!start) return false
        const diff = Math.abs(parseDay(start).getTime() - startMs)
        return !Number.isNaN(diff) && diff <= 86400000
      })
    }
    if (match) {
      return {
        oid: textValue(match.oid),
        workTime: textValue(match.workTime) || want,
        workContent: textValue(match.workContent),
      }
    }
    if (list.length < 100) break
  }
  return null
}

/** 登记单详情（扁平任务行），是判断「任务是否已有工时行」的可靠来源。 */
async function getRegisterDetail(db: WorkbenchDb, registerOid: string): Promise<RegisterLine[]> {
  const json = await crmRequest<{ workItemDetails?: RawWeekGroup[] | null } | null>(
    db,
    'GET',
    '/ipd/rest/v1/workHour/getWorkHourRegister?oid=' + encodeURIComponent(registerOid),
  )
  const lines: RegisterLine[] = []
  for (const group of json?.workItemDetails ?? []) {
    for (const line of group.workHourTaskDetails ?? []) {
      if (typeof line.oid === 'string') {
        lines.push({ ...line, oid: line.oid, parentOid: group.oid, parentName: group.name })
      }
    }
  }
  return lines
}

async function fetchWeekTaskGroups(
  db: WorkbenchDb,
  startDay: string,
  endDay: string,
): Promise<RawWeekGroup[] | null> {
  return crmRequest<RawWeekGroup[] | null>(
    db,
    'POST',
    '/ipd/rest/v1/workHour/queryTaskByWorkItemType',
    {
      startTime: startDay + ' 00:00:00',
      finishTime: endDay + ' 23:59:59',
      workItemType: 'requirement',
    },
  )
}

/** 把周任务树拍平成「行 + 所属分组」，查询与写入两处共用。 */
function flattenWeekTasks(
  groups: RawWeekGroup[] | null,
): Array<{ line: RawTaskLine; group: RawWeekGroup | null }> {
  const rows: Array<{ line: RawTaskLine; group: RawWeekGroup | null }> = []
  for (const group of groups ?? []) {
    for (const line of group.workHourTaskDetails ?? []) {
      if (textValue(line.oid)) rows.push({ line, group })
    }
  }
  return rows
}

/** 一周内的填报状态：queryTaskByWorkItemType 的树拍平，再用登记单详情校准行值。 */
async function fetchWeekHours(
  db: WorkbenchDb,
  startDay: string,
  endDay: string,
): Promise<WeekHoursInfo> {
  const groups = await fetchWeekTaskGroups(db, startDay, endDay)
  const tasks: WorkHourTask[] = []
  for (const row of flattenWeekTasks(groups)) tasks.push(mapTaskLine(row.line, row.group))
  const register = await findWeekRegister(db, startDay, endDay)
  let registerOid: string | null = null
  if (register) {
    registerOid = register.oid
    const lineMap = new Map<string, RegisterLine>()
    for (const line of await getRegisterDetail(db, register.oid)) lineMap.set(line.oid, line)
    for (const task of tasks) {
      const line = lineMap.get(task.oid)
      if (!line) continue
      task.registerHour = numValue(line.registerHour)
      task.registerHourSum = numValue(line.registerHourSum)
    }
  }
  return { startDay, endDay, registerOid, tasks }
}

/** 组装站内工时登记的树形载荷（需求 → workHourTaskDetails）。 */
function buildWorkItemTree(rows: Array<{ payload: TaskPayload; registerHour: number }>): unknown[] {
  const byParent = new Map<string, { parentName: string; tasks: unknown[] }>()
  for (const { payload, registerHour } of rows) {
    let bucket = byParent.get(payload.parentOid)
    if (!bucket) {
      bucket = { parentName: payload.parentName, tasks: [] }
      byParent.set(payload.parentOid, bucket)
    }
    bucket.tasks.push({
      oid: payload.oid,
      otype: TASK_OTYPE,
      name: payload.name,
      scheduleStartDate: payload.scheduleStartDate,
      scheduleFinishDate: payload.scheduleFinishDate,
      estimateHour: payload.estimateHour,
      registerHourSum: payload.registerHourSum,
      taskHourOid: payload.taskHourOid,
      taskHourOtype: payload.taskHourOtype,
      parentOid: payload.parentOid,
      batchOid: payload.batchOid,
      completionrate: payload.completionrate,
      registerHour,
      residueHour: payload.estimateHour - payload.registerHourSum,
      workHourTaskDetails: [],
    })
  }
  return Array.from(byParent.entries()).map(([oid, value]) => ({
    oid,
    otype: REQUIREMENT_OTYPE,
    name: value.parentName,
    parentOid: '',
    workHourTaskDetails: value.tasks,
  }))
}

/**
 * 把工时写进周登记单（幂等）：无单建单、已有工时行走 update、无行走 add；
 * 成功后按需把任务标记为已完成。
 * 语义与 CRM 的周登记单一致：传入的是该任务本周的登记工时（绝对值），直接替换行值，不累加。
 */
async function fillWorkHours(db: WorkbenchDb, input: FillHoursInput): Promise<FillHoursResult> {
  const items = input.items.filter((item) => item.hours > 0)
  const results: FillHoursResultItem[] = []
  if (!items.length) return { mode: 'none', items: [] }

  const register = await findWeekRegister(db, input.startDay, input.endDay)
  const registerOid = register ? register.oid : null
  const lineMap = new Map<string, RegisterLine>()
  if (registerOid) {
    for (const line of await getRegisterDetail(db, registerOid)) lineMap.set(line.oid, line)
  }
  // 重拉周任务，载荷字段用最新值（弹窗停留期间数据可能变化）
  const groups = await fetchWeekTaskGroups(db, input.startDay, input.endDay)
  const taskMap = new Map<string, { line: RawTaskLine; group: RawWeekGroup | null }>()
  for (const row of flattenWeekTasks(groups)) taskMap.set(textValue(row.line.oid), row)

  const fallbackMap = new Map<string, CrmTask>()
  for (const task of input.fallbackTasks ?? []) fallbackMap.set(task.oid, task)

  const prepared: Array<{ payload: TaskPayload; registerHour: number }> = []
  for (const item of items) {
    const found = taskMap.get(item.taskId)
    const line = lineMap.get(item.taskId) ?? null
    const raw = line ?? (found ? found.line : null)
    const fallback = fallbackMap.get(item.taskId)
    if (!raw && !fallback) {
      results.push({
        taskId: item.taskId,
        name: '',
        status: 'skipped',
        message: '任务不在本周填报范围内',
      })
      continue
    }
    const group = found ? found.group : null
    let payload: TaskPayload
    if (raw) {
      const task = mapTaskLine(raw, group)
      payload = {
        oid: task.oid,
        otype: textValue(raw.otype) || TASK_OTYPE,
        name: task.name,
        parentOid: line ? textValue(line.parentOid) || task.parentOid : task.parentOid,
        parentName: line ? textValue(line.parentName) || task.parentName : task.parentName,
        scheduleStartDate: task.scheduleStartDate,
        scheduleFinishDate: task.scheduleFinishDate,
        estimateHour: task.estimateHour,
        registerHourSum: task.registerHourSum,
        // 只认登记单详情：queryTaskByWorkItemType 的 taskHourOid 会滞后（参考实现明确弃用），
        // 用它会把这个周该新增的行误判成 update。
        taskHourOid: line && typeof line.taskHourOid === 'string' ? line.taskHourOid : null,
        taskHourOtype: line && typeof line.taskHourOtype === 'string' ? line.taskHourOtype : null,
        batchOid: registerOid,
        completionrate: task.completionrate,
      }
    } else if (fallback) {
      // 任务不在本周调度：用迭代任务行 + 需求引用构造登记树节点（与周登记单的树形载荷同构）
      payload = {
        oid: fallback.oid,
        otype: fallback.otype || TASK_OTYPE,
        name: fallback.name,
        parentOid: fallback.refOid,
        parentName: fallback.refName || fallback.name,
        scheduleStartDate: fallback.planStart,
        scheduleFinishDate: fallback.planEnd,
        estimateHour: fallback.estimatehour,
        registerHourSum: fallback.actualhour,
        taskHourOid: null,
        taskHourOtype: null,
        batchOid: registerOid,
        completionrate: 0,
      }
    } else {
      continue
    }
    prepared.push({ payload, registerHour: item.hours })
    results.push({
      taskId: item.taskId,
      name: payload.name,
      status: 'filled',
      message: '登记 ' + item.hours + 'h',
    })
  }

  let mode: FillHoursResult['mode'] = 'none'
  if (prepared.length > 0) {
    if (!registerOid) {
      await crmRequest(db, 'POST', '/ipd/rest/v1/workHour/createWorkHourRegister', {
        workItemType: 'requirement',
        startTime: input.startDay + ' 00:00:00',
        finishTime: input.endDay + ' 23:59:59',
        workItemDetails: buildWorkItemTree(prepared),
      })
      mode = 'create'
    } else {
      const withLine = prepared.filter((row) => row.payload.taskHourOid !== null)
      const withoutLine = prepared.filter((row) => row.payload.taskHourOid === null)
      const workHourUpdates: Array<{ operationType: string; workItemDetails: unknown[] }> = []
      if (withLine.length > 0) {
        workHourUpdates.push({
          operationType: 'update',
          workItemDetails: buildWorkItemTree(withLine),
        })
      }
      if (withoutLine.length > 0) {
        workHourUpdates.push({
          operationType: 'add',
          workItemDetails: buildWorkItemTree(withoutLine),
        })
      }
      // 工作内容：登记单已有内容、任务名与备注合并，避免覆盖站内手写内容
      const names = String(register?.workContent ?? '')
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)
      for (const row of prepared) {
        if (!names.includes(row.payload.name)) names.push(row.payload.name)
      }
      await crmRequest(db, 'POST', '/ipd/rest/v1/workHour/updateWorkHourRegister', {
        oid: registerOid,
        workContent: names.join(';'),
        workHourUpdates,
      })
      mode = 'update'
    }
    // 只有填写调用成功（或幂等跳过）才标记完成，防止工时没进去却标完成
    for (const item of items) {
      if (!item.complete) continue
      const entry = results.find((result) => result.taskId === item.taskId)
      if (!entry || entry.status !== 'filled') continue
      try {
        await completeTask(db, item.taskId)
        entry.status = 'completed'
        entry.message = '已登记并标记完成'
      } catch (error) {
        entry.status = 'failed'
        entry.message =
          '已登记但标记完成失败：' + (error instanceof Error ? error.message : String(error))
      }
    }
  }
  return { mode, items: results }
}

/** 标记任务为已完成（字段名 compelteSate 是接口本身的拼写）。 */
async function completeTask(db: WorkbenchDb, oid: string, otype = TASK_OTYPE): Promise<void> {
  await crmRequest(db, 'POST', '/ipd/rest/v1/plantask/completeTask', {
    identifier: { oid, otype },
    compelteSate: 'COMPLETED',
  })
}

/** 区间内未提交送审的工时记录：条数与待送审 oid（站内提交按钮红点同款）。 */
async function fetchUnsubmitted(
  db: WorkbenchDb,
  startDate: string,
  endDate: string,
): Promise<UnsubmittedInfo> {
  const json = await crmRequest<{ count?: unknown; oids?: unknown } | null>(
    db,
    'POST',
    '/ipd/rest/v1/workHour/getNoStartWorkHour',
    {
      startTime: startDate + ' 00:00:00',
      finishTime: endDate + ' 23:59:59',
      keyword: '',
      baseObjectList: [],
    },
  )
  const oids = Array.isArray(json?.oids) ? json.oids.map(textValue).filter(Boolean) : []
  return { count: numValue(json?.count), oids }
}

/** 提交送审：把工时记录批量发起审批流程（站内「提交」同款）。返回提交条数。 */
async function submitWorkHours(db: WorkbenchDb, oids: string[]): Promise<number> {
  const list = oids.map(textValue).filter(Boolean)
  if (list.length === 0) return 0
  const json = await crmRequest<unknown>(
    db,
    'POST',
    '/ipd/rest/v1/workHourReview/batchCreateFlow',
    {
      oids: list,
    },
  )
  // 站内把响应数字当「已提交条数」展示；缺省时按入参条数计
  const num = typeof json === 'number' ? json : Number(json)
  return Number.isFinite(num) && num > 0 ? num : list.length
}

/**
 * 钉钉考勤加班统计：按日调用考勤 MCP（Streamable HTTP JSON-RPC）拉打卡流水，
 * 工作日 / 休息日以钉钉考勤组（isRest）为准（调休补班的周六 = 工作日，法定假日 = 休息日），
 * 仅在 isRest 缺失时退回按星期几判断。
 */

const OVERTIME_START_MINUTES = 18 * 60 + 30
const CONCURRENCY = 6
const RETRIES = 2
const MCP_TIMEOUT_MS = 15000

const JSON_HEADERS: Record<string, string> = {
  accept: 'application/json, text/event-stream',
  'content-type': 'application/json',
}

interface CheckRecord {
  userCheckTime?: unknown
  invalidRecordType?: unknown
  checkType?: unknown
}

interface DayPayload {
  records: CheckRecord[]
  isRest: boolean | null
  failed: boolean
}

/** JSON-RPC over streamable HTTP；兼容 JSON 与 SSE 两种响应体，返回最外层信封。 */
async function rpc(
  url: string,
  sid: string | null,
  body: unknown,
): Promise<Record<string, unknown>> {
  const headers: Record<string, string> = { ...JSON_HEADERS }
  if (sid) headers['mcp-session-id'] = sid
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(MCP_TIMEOUT_MS),
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error('HTTP ' + String(res.status) + (text ? ' ' + text.slice(0, 150) : ''))
  }
  const payload = parseRpcPayload(text)
  if (payload === null) throw new Error('MCP 响应不是有效 JSON 或 SSE')
  return payload
}

function parseRpcPayload(text: string): Record<string, unknown> | null {
  const trimmed = text.trim()
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed) as Record<string, unknown>
    } catch {
      return null
    }
  }
  // SSE：取第一条带 result / error 的 data 行
  for (const line of trimmed.split('\n')) {
    if (!line.startsWith('data:')) continue
    const data = line.slice(5).trim()
    if (!data || data === '[DONE]') continue
    try {
      const parsed = JSON.parse(data) as Record<string, unknown>
      if (parsed.result !== undefined || parsed.error !== undefined) return parsed
    } catch {
      // 继续找下一段 data
    }
  }
  return null
}

/** 初始化 MCP 会话：无状态网关（钉钉）不返回会话头 → null；有状态网关返回 sid 并补 initialized 通知。 */
async function initSession(url: string): Promise<string | null> {
  let sid: string | null = null
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { ...JSON_HEADERS },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'workbench', version: '0.1.0' },
        },
      }),
      signal: AbortSignal.timeout(MCP_TIMEOUT_MS),
    })
    sid = res.headers.get('mcp-session-id')
    await res.text().catch(() => '')
  } catch {
    // 初始化失败按无状态继续，真实错误由工具调用暴露
    return null
  }
  if (!sid) return null
  try {
    await fetch(url, {
      method: 'POST',
      headers: { ...JSON_HEADERS, 'mcp-session-id': sid },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      signal: AbortSignal.timeout(MCP_TIMEOUT_MS),
    })
  } catch {
    // 通知失败不阻断
  }
  return sid
}

async function callTool(
  url: string,
  sid: string | null,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const envelope = await rpc(url, sid, {
    jsonrpc: '2.0',
    id: Date.now(),
    method: 'tools/call',
    params: { name, arguments: args },
  })
  if (envelope.error !== undefined && envelope.error !== null) {
    const err = envelope.error as { message?: unknown }
    throw new Error(
      typeof err.message === 'string' && err.message ? err.message : 'MCP 工具调用失败',
    )
  }
  const result = envelope.result as
    | {
        isError?: boolean
        content?: Array<{ type?: string; text?: string }>
        structuredContent?: unknown
      }
    | undefined
  if (!result) throw new Error('MCP 响应缺少 result')
  if (result.isError === true) {
    const text = result.content?.find((item) => item.type === 'text')?.text
    throw new Error(text || 'MCP 工具调用失败')
  }
  if (result.structuredContent !== undefined) return result.structuredContent
  const textItem = result.content?.find((item) => item.type === 'text')
  if (textItem && typeof textItem.text === 'string') {
    try {
      return JSON.parse(textItem.text)
    } catch {
      return textItem.text
    }
  }
  return result
}

async function fetchDay(
  url: string,
  sid: string | null,
  date: Date,
): Promise<{ date: Date; payload: DayPayload; error: string | null }> {
  const base = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  let payload: DayPayload = { records: [], isRest: null, failed: true }
  let lastError = ''
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await new Promise((resolve) => setTimeout(resolve, 400 * attempt))
    try {
      const structured = (await callTool(url, sid, 'get_personal_attendance_records', {
        workDate: base,
      })) as { result?: { isRest?: unknown; recordList?: unknown } } | null
      const inner = structured && typeof structured === 'object' ? structured.result : undefined
      if (!inner || typeof inner !== 'object') {
        lastError = '考勤响应缺少 result 字段'
        continue
      }
      payload = {
        records: Array.isArray(inner.recordList) ? (inner.recordList as CheckRecord[]) : [],
        isRest: typeof inner.isRest === 'boolean' ? inner.isRest : null,
        failed: false,
      }
      return { date, payload, error: null }
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error)
    }
  }
  return { date, payload, error: lastError || '未知错误' }
}

async function mapPool<T, R>(
  items: readonly T[],
  limit: number,
  run: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = Array.from({ length: items.length }) as R[]
  let cursor = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await run(items[index])
    }
  })
  await Promise.all(workers)
  return results
}

function isWeekend(date: Date): boolean {
  const weekday = date.getDay()
  return weekday === 0 || weekday === 6
}

function formatClock(ms: number): string {
  const time = new Date(ms)
  return String(time.getHours()).padStart(2, '0') + ':' + String(time.getMinutes()).padStart(2, '0')
}

function summarizeDay(date: Date, payload: DayPayload | undefined): OvertimeDay {
  const isFuture = payload === undefined
  const failed = payload ? payload.failed : false
  const valid = (payload ? payload.records : []).filter(
    (record) =>
      typeof record.invalidRecordType !== 'string' && typeof record.userCheckTime === 'number',
  )
  const times = valid.map((record) => Number(record.userCheckTime))
  const first = times.length > 0 ? Math.min(...times) : null
  const last = times.length > 0 ? Math.max(...times) : null
  const isRest = payload
    ? payload.isRest === null
      ? isWeekend(date)
      : payload.isRest
    : isWeekend(date)
  let minutes = 0
  if (!isFuture && !failed && last !== null) {
    // 与参考实现（daix-gui overtime_cmd.rs）一致：工作日与休息日都按「最晚打卡 − 18:30」计，
    // 休息日不额外套白天时段，否则周六上一天班会凭空多出数小时加班。
    const base = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    const line = base + OVERTIME_START_MINUTES * 60000
    minutes = last > line ? Math.floor((last - line) / 60000) : 0
  }
  let status: OvertimeStatus
  if (isFuture) status = 'pending'
  else if (failed) status = 'error'
  else if (isRest) status = 'rest'
  else if (minutes > 0) status = 'ot'
  else if (times.length === 0) status = 'incomplete'
  else status = 'none'
  return {
    date: toIsoDay(date),
    minutes,
    status,
    firstCheckIn: first !== null ? formatClock(first) : null,
    lastCheckOut: last !== null ? formatClock(last) : null,
    workday: !isRest,
  }
}

/** 工时月账期（26~25）的加班日明细与合计；整期都按钉钉排班统计。 */
async function fetchOvertimeSummary(
  db: WorkbenchDb,
  period: HoursPeriod,
): Promise<OvertimeSummary> {
  const mcpUrl = getDingtalkMcpUrl(db)
  if (!mcpUrl) {
    throw new IpcError('请先在设置中填写钉钉考勤 MCP 地址', { needsSetup: true })
  }
  const start = parseDay(period.startDate)
  const end = parseDay(period.endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new IpcError('工时月账期的日期无效')
  }
  if (start > end) throw new IpcError('工时月账期的开始晚于结束')
  const allDates: Date[] = []
  for (let day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
    allDates.push(new Date(day))
  }
  // 整期都查：未来日期的调休与否同样以钉钉 isRest 为准，只按周末兜底会把工作日基数算错
  const queryDates = allDates
  const sid = await initSession(mcpUrl)
  const payloadByDate = new Map<string, DayPayload>()
  let lastError: string | null = null
  if (queryDates.length > 0) {
    const items = await mapPool(queryDates, CONCURRENCY, (date) => fetchDay(mcpUrl, sid, date))
    for (const item of items) {
      payloadByDate.set(toIsoDay(item.date), item.payload)
      if (item.error) lastError = item.error
    }
  }
  let okCalls = 0
  for (const payload of payloadByDate.values()) {
    if (!payload.failed) okCalls += 1
  }
  if (queryDates.length > 0 && okCalls === 0) {
    // 把底层原因带给界面：网关地址贴错、HTTP 状态、MCP 业务错误都能直接看到
    throw new IpcError(
      '钉钉考勤网关不可用：所有日期都拉取失败' +
        (lastError ? '（' + lastError + '）' : '，请检查 MCP 地址'),
    )
  }
  const days: OvertimeDay[] = []
  let totalMinutes = 0
  let workdays = 0
  for (const date of allDates) {
    const day = summarizeDay(date, payloadByDate.get(toIsoDay(date)))
    days.push(day)
    totalMinutes += day.minutes
    if (day.workday) workdays += 1
  }
  // 差值口径与 daix-gui 一致：工作日 × 1h − 已加班；负数表示多加
  const remainingMinutes = workdays * 60 - totalMinutes
  return {
    startDate: period.startDate,
    endDate: period.endDate,
    totalMinutes,
    remainingMinutes,
    days,
  }
}

/** CRM 数据服务：会话、迭代任务、工时登记与钉钉加班统计。一个域一个类，公共方法即 IPC 面。 */
export class CrmService {
  // 显式字段：Node 的 strip-only 类型擦除不支持构造参数属性（ADR 0012）。
  readonly #db: WorkbenchDb

  constructor(db: WorkbenchDb, capabilities: CrmCapabilities) {
    this.#db = db
    injectedCapabilities = capabilities
  }

  /** 登录态与配置状态；密码与令牌不出主进程。 */
  session(): CrmSessionInfo {
    const state = crmSessionState()
    const status = credentialsStatus(this.#db)
    return {
      loggedIn: Boolean(state.authorization),
      userName: state.userInfo?.userName ?? '',
      userFullName: state.userInfo?.userFullName ?? '',
      crmAccountMasked: status.crmAccountMasked,
      crmAccount: status.crmAccount,
      dingtalkMcpUrl: status.dingtalkMcpUrl,
      hasCredentials: status.hasCredentials,
      hasDingtalkMcpUrl: status.hasDingtalkMcpUrl,
    }
  }

  /** 用已保存的凭证登录；失败时返回 ok=false 与原因。 */
  login(): Promise<OpResult<CrmSessionInfo>> {
    return opResult(async () => {
      await ensureCrmLogin(this.#db)
      return this.session()
    })
  }

  /** 保存集成配置；密码留空表示保留已保存的密码。登录失败不阻塞保存。 */
  async setCredentials(input: CrmCredentialsInput): Promise<OpResult<CrmSessionInfo>> {
    try {
      await saveCredentials(this.#db, input)
    } catch (error) {
      return {
        ok: false,
        message: '保存凭证失败：' + (error instanceof Error ? error.message : String(error)),
      }
    }
    // 凭证变了就清掉旧会话，确保用新凭证重新登录
    clearCrmSession()
    let message: string | undefined
    try {
      await ensureCrmLogin(this.#db)
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    return { ok: true, data: this.session(), message }
  }

  /** 迭代周期（21~20）内的任务。 */
  tasks(period: IterationPeriod): Promise<OpResult<CrmTask[]>> {
    return opResult(() => fetchIterationTasks(this.#db, period))
  }

  /** 工时月账期（26~25）的加班日明细。 */
  overtime(period: HoursPeriod): Promise<OpResult<OvertimeSummary>> {
    return opResult(() => fetchOvertimeSummary(this.#db, period))
  }

  /** 一周内的工时填报状态（含登记单行值）。 */
  weekHours(input: { startDay: string; endDay: string }): Promise<OpResult<WeekHoursInfo>> {
    return opResult(() => fetchWeekHours(this.#db, input.startDay, input.endDay))
  }

  /** 把工时写进周登记单；可同时标记任务完成。 */
  fillHours(input: FillHoursInput): Promise<OpResult<FillHoursResult>> {
    return opResult(() => fillWorkHours(this.#db, input))
  }

  /** 区间内未提交送审的登记条数与待送审 oid。 */
  unsubmitted(input: { startDate: string; endDate: string }): Promise<OpResult<UnsubmittedInfo>> {
    return opResult(() => fetchUnsubmitted(this.#db, input.startDate, input.endDate))
  }

  /** 把工时记录批量提交送审；返回提交条数。 */
  submitWorkHours(oids: string[]): Promise<OpResult<number>> {
    return opResult(() => submitWorkHours(this.#db, oids))
  }

  /** 标记任务为已完成。 */
  completeTask(input: { oid: string; otype: string }): Promise<OpResult<null>> {
    return opResult(async () => {
      await completeTask(this.#db, input.oid, input.otype)
      return null
    })
  }
}
