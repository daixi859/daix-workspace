/**
 * 服务管理模块的主进程入口：导出命名空间与服务类，由组合根注入依赖并注册。
 * nginx 与 PLM 配置是纯 Node 工具，随模块走，内部经 plm.service / proxy.service 使用（ADR 0012）。
 */
import type { WorkbenchNamespaces } from '@workbench/contracts/surface'
import type { PlmService as PlmNs } from './plm.service.ts'
import type { ProxyService as ProxyNs } from './proxy.service.ts'

declare module '@workbench/contracts/surface' {
  interface WorkbenchNamespaces {
    services: PlmNs
    proxy: ProxyNs
  }
}

export type { WorkbenchNamespaces }
export { PlmService } from './plm.service.ts'
export { ProxyService } from './proxy.service.ts'
