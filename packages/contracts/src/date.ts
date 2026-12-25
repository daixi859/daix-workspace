/** 本地时区下的日期工具：日期一律按本地时区处理，不走 UTC。 */
// 主进程与渲染进程同口径：原来的 src/main/lib/day.ts 与 src/renderer/lib/date.ts
// 是两份几乎重复的实现，拆包时合到这里（ADR 0012）。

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

/** 主进程侧的旧名字；与 today 同义，保留以免调用点全改。 */
export const todayIso = today

export function parseDay(iso: string): Date {
  const parts = iso.split('-').map(Number)
  return new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1, 12, 0, 0, 0)
}

function addDays(iso: string, days: number): string {
  const date = parseDay(iso)
  date.setDate(date.getDate() + days)
  return toIsoDay(date)
}

/** a − b，单位是天。 */
function diffDays(a: string, b: string): number {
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

/** MM-DD：跨月区间里省掉年份，只留月日。 */
export function shortDay(iso: string): string {
  return iso.slice(5)
}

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
