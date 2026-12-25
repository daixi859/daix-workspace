/** 取值口径：严格版（接口按声明类型给值）与宽松版（库/表单里来的任意值）分开写，别混用。 */

export type Raw = Record<string, unknown>

/** 严格要求字符串：类型不对就当没有。 */
export const text = (value: unknown): string => (typeof value === 'string' ? value : '')

/** 严格要求数字：类型不对就当 0。 */
export const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0

/** 数字或 null：可空数值字段用，别把缺失当成 0。 */
export const countOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

/** 宽松取字符串：数字、布尔、null 都统一成字符串。 */
export function textValue(value: unknown): string {
  return typeof value === 'string'
    ? value
    : value === null || value === undefined
      ? ''
      : String(value)
}

/** 宽松取数字：允许数字字符串（工时、条数这类字段）。 */
export function numValue(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export const list = (value: unknown): Raw[] => (Array.isArray(value) ? (value as Raw[]) : [])

export const bag = (value: unknown): Raw =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {}

/** 接口里的 0/1 布尔位。 */
export const flag = (value: unknown): boolean => value === 1 || value === true
