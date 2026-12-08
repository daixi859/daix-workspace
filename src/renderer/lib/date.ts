import type { DueScope } from '@shared/types'

/** 本地时区下的 YYYY-MM-DD。不走 toISOString，避免时区把日期挪走。 */
export function toIsoDay(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return y + '-' + m + '-' + d
}

export function today(): string {
  return toIsoDay(new Date())
}

export function parseDay(iso: string): Date {
  const parts = iso.split('-').map(Number)
  return new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1, 12, 0, 0, 0)
}

export function addDays(iso: string, days: number): string {
  const date = parseDay(iso)
  date.setDate(date.getDate() + days)
  return toIsoDay(date)
}

/** a − b，单位是天。 */
export function diffDays(a: string, b: string): number {
  return Math.round((parseDay(a).getTime() - parseDay(b).getTime()) / 86_400_000)
}

/** 周一为一周的第一天。 */
export function startOfWeek(iso: string): string {
  const date = parseDay(iso)
  const weekday = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - weekday)
  return toIsoDay(date)
}

export function endOfWeek(iso: string): string {
  return addDays(startOfWeek(iso), 6)
}

export type DueScopeOf = DueScope

export function dueScope(dueDate: string | null, now: string = today()): DueScope {
  if (!dueDate) return 'none'
  if (dueDate < now) return 'overdue'
  if (dueDate === now) return 'today'
  if (dueDate <= endOfWeek(now)) return 'week'
  return 'later'
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function formatDay(iso: string, now: string = today()): string {
  const delta = diffDays(iso, now)
  if (delta === 0) return '今天'
  if (delta === 1) return '明天'
  if (delta === -1) return '昨天'
  const date = parseDay(iso)
  const sameYear = date.getFullYear() === parseDay(now).getFullYear()
  const base = String(date.getMonth() + 1) + ' 月 ' + String(date.getDate()) + ' 日'
  return sameYear ? base : String(date.getFullYear()) + ' 年 ' + base
}

/** 密集表格用的短日期：同年「12月6日」，跨年「27/1/11」。 */
export function formatDayCompact(iso: string, now: string = today()): string {
  const date = parseDay(iso)
  const sameYear = date.getFullYear() === parseDay(now).getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  return sameYear
    ? month + '月' + day + '日'
    : String(date.getFullYear()).slice(2) + '/' + month + '/' + day
}

/** 到期日：最近的用「今天 / 明天 / 昨天」，其余用短日期。 */
export function formatDue(iso: string, now: string = today()): string {
  const delta = diffDays(iso, now)
  if (delta === 0) return '今天'
  if (delta === 1) return '明天'
  if (delta === -1) return '昨天'
  return formatDayCompact(iso, now)
}

export function formatWeekday(iso: string): string {
  return WEEKDAYS[parseDay(iso).getDay()] ?? ''
}

export function formatDateTime(iso: string, now: string = today()): string {
  const date = new Date(iso)
  const day = toIsoDay(date)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const time = hh + ':' + mm
  const delta = diffDays(day, now)
  if (delta === 0) return '今天 ' + time
  if (delta === -1) return '昨天 ' + time
  return formatDay(day, now) + ' ' + time
}

/** 逾期天数：已逾期返回正数。 */
export function overdueDays(dueDate: string, now: string = today()): number {
  return diffDays(now, dueDate)
}
