/** 主进程侧的本地日期与取值工具：日期一律按本地时区处理，不走 UTC。 */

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

export function textValue(value: unknown): string {
  return typeof value === 'string'
    ? value
    : value === null || value === undefined
      ? ''
      : String(value)
}

export function numValue(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}
