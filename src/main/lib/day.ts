/** 主进程侧的本地日期工具：日期一律按本地时区处理，不走 UTC。 */

export function toIsoDay(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
}

export function parseDay(iso: string): Date {
  const parts = iso.split('-').map(Number)
  return new Date(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1, 12, 0, 0, 0)
}

export function todayIso(): string {
  return toIsoDay(new Date())
}
