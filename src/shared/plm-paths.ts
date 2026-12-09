/** PLM 项目路径清洗：设置分区、主进程存储共用同一份规则。 */

/**
 * 按换行 / 逗号 / 分号切分，去空与重复，统一正斜杠，至多 20 条。
 * 入参宽容：字符串或字符串数组都收（textarea 原文与已解析列表都能进）。
 */
export function parsePathList(input: unknown): string[] {
  const parts = typeof input === 'string' ? input.split(/[\n,;]/) : input
  if (!Array.isArray(parts)) return []
  const out: string[] = []
  for (const part of parts) {
    if (typeof part !== 'string') continue
    const dir = part.trim().replace(/\\/g, '/')
    if (dir && !out.includes(dir)) out.push(dir)
    if (out.length >= 20) break
  }
  return out
}
