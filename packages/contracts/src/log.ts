/** 日志环形缓冲上限：主进程与渲染层共用。 */
export const MAX_LOGS = 500

/** 日志覆盖语义：进度条只替换最近一条进度行，不碰中间插入的普通日志。 */
export function findProgressive<T extends { progressive: boolean }>(list: readonly T[]): number {
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].progressive) return i
  }
  return -1
}

/**
 * 合并一条日志：进度段替换最近一条进度行，其余追加；超出上限时从头截断。
 * 主进程缓冲与渲染层缓冲共用这一份语义。
 */
export function mergeLog<T extends { progressive: boolean }>(
  list: T[],
  entry: T,
  progressive: boolean,
): void {
  const index = progressive ? findProgressive(list) : -1
  if (index >= 0) list[index] = { ...entry, progressive: true }
  else list.push(entry)
  if (list.length > MAX_LOGS) list.splice(0, list.length - MAX_LOGS)
}
