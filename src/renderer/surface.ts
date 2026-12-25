/**
 * 能力面声明合并的应用侧增补（ADR 0012）。
 *
 * 模块包的命名空间由各自 host 入口 `declare module` 声明，这里只挂本应用自己的
 * 三个命名空间（app、外观与窗口——它们不是某个模块的职责）。
 *
 * 副作用 import 各模块 host 入口，把它们的声明拉进类型程序。
 */
import type { WorkbenchNamespaces } from '@workbench/contracts/surface'
import type {} from '@workbench/module-community/host'
import type {} from '@workbench/module-crm/host'
import type {} from '@workbench/module-docs/host'
import type {} from '@workbench/module-services/host'
import type { AppService } from '@main/data-service/app.service'
import type {
  AppearanceService,
  ModulesService,
  OverviewService,
} from '@main/data-service/shell.service'
import type { WindowService } from '@main/data-service/window.service'

declare module '@workbench/contracts/surface' {
  interface WorkbenchNamespaces {
    app: AppService
    appearance: AppearanceService
    modules: ModulesService
    overview: OverviewService
    window: WindowService
  }
}

export type { WorkbenchNamespaces }
