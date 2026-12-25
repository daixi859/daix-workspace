/**
 * 数据服务：取数与改数只走这里，是全仓唯一直接碰 window.workbench 的文件。
 *
 * 能力面由声明合并得来——各包往 contracts 的 WorkbenchNamespaces 挂自己的命名空间，
 * 所以这里不需要 import 主进程代码，也就没有「外壳反向依赖组合根」那条边（ADR 0012）。
 */
import type { WorkbenchSurface } from '@workbench/contracts/surface'

export const service: WorkbenchSurface = window.workbench
