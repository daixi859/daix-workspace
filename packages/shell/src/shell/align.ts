/**
 * 模块顺序与清单的对齐规则。
 *
 * 单独成文件而不是放在 state.ts：state 在 import 时就会读 window.matchMedia，
 * 规则放这里才能在纯 Node 里直接测（ADR 0012 的可测性目标）。
 */
export function alignModules<T extends { order: string[]; disabled: string[] }>(
  state: T,
  known: readonly string[],
): T {
  const present = new Set(known)
  const order = state.order.filter((id) => present.has(id))
  for (const id of known) if (!order.includes(id)) order.push(id)
  const middle = order.filter((id) => id !== 'overview' && id !== 'settings')
  return {
    ...state,
    order: ['overview', ...middle, 'settings'],
    disabled: state.disabled.filter((id) => present.has(id)),
  }
}
