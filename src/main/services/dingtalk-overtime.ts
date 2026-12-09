/**
 * 钉钉考勤加班统计：按日调用考勤 MCP（Streamable HTTP JSON-RPC）拉打卡流水，
 * 工作日 / 休息日以钉钉考勤组（isRest）为准（调休补班的周六 = 工作日，法定假日 = 休息日），
 * 仅在 isRest 缺失时退回按星期几判断。
 */
import type { HoursPeriod, OvertimeDay, OvertimeStatus, OvertimeSummary } from '@shared/types'
import { CrmError } from './crm-client'
import { getDingtalkMcpUrl } from './crm-credentials'
import { parseDay, toIsoDay } from './day'

const OVERTIME_START_MINUTES = 18 * 60 + 30
const CONCURRENCY = 6
const RETRIES = 2
const TIMEOUT_MS = 15000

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
    signal: AbortSignal.timeout(TIMEOUT_MS),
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
      signal: AbortSignal.timeout(TIMEOUT_MS),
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
      signal: AbortSignal.timeout(TIMEOUT_MS),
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
export async function fetchOvertimeSummary(period: HoursPeriod): Promise<OvertimeSummary> {
  const mcpUrl = getDingtalkMcpUrl()
  if (!mcpUrl) {
    throw new CrmError('请先在设置中填写钉钉考勤 MCP 地址', { needsSetup: true })
  }
  const start = parseDay(period.startDate)
  const end = parseDay(period.endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new CrmError('工时月账期的日期无效')
  }
  if (start > end) throw new CrmError('工时月账期的开始晚于结束')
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
    throw new CrmError(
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
