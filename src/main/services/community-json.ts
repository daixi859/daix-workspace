/** 解析接口 JSON 的小工具；客户端、存储与转换共用，保证取值口径一致。 */
export type Raw = Record<string, unknown>

export const text = (value: unknown): string => (typeof value === 'string' ? value : '')
export const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : 0
export const list = (value: unknown): Raw[] => (Array.isArray(value) ? (value as Raw[]) : [])
export const bag = (value: unknown): Raw =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Raw) : {}
