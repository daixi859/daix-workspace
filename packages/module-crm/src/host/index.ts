/**
 * CRM 模块的主进程入口。密码用 safeStorage 加密，那是 electron 能力，
 * 由组合根经 CrmCapabilities 注入，本包不 import electron（ADR 0012）。
 */
import type { WorkbenchNamespaces } from '@workbench/contracts/surface'
import type { CrmService as CrmNs } from './crm.service.ts'

declare module '@workbench/contracts/surface' {
  interface WorkbenchNamespaces {
    crm: CrmNs
  }
}

export type { WorkbenchNamespaces }
export { CrmService, type CrmCapabilities } from './crm.service.ts'
