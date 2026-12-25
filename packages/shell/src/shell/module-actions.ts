/**
 * 模块的启用与排序：规则只有两条——清单里 `locked` 的模块不能禁用、不能移动。
 * 单独一层是为了让 shell/state 不必 import 注册表：清单 → 模块 → 模块状态 → state，
 * 再加一条 state → registry 就成环，顶层求值顺序一变就会踩 TDZ。
 */
import type { ModuleId } from '@workbench/contracts/types'
import { isModuleLocked } from './registry'
import { modules, saveModules } from './state'

export function setModuleEnabled(id: ModuleId, enabled: boolean): void {
  if (isModuleLocked(id)) return
  const disabled = enabled
    ? modules.value.disabled.filter((candidate) => candidate !== id)
    : [...modules.value.disabled, id]
  void saveModules({ order: [...modules.value.order], disabled })
}

/** 在可移动的模块之间上移或下移一位。 */
export function moveModule(id: ModuleId, direction: -1 | 1): void {
  if (isModuleLocked(id)) return
  const order = [...modules.value.order]
  const movable = order.filter((candidate) => !isModuleLocked(candidate))
  const from = movable.indexOf(id)
  const to = from + direction
  if (from === -1 || to < 0 || to >= movable.length) return
  const a = order.indexOf(id)
  const b = order.indexOf(movable[to])
  ;[order[a], order[b]] = [order[b], order[a]]
  void saveModules({ order, disabled: [...modules.value.disabled] })
}
