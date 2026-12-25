/**
 * 里海的朋友们模块的主进程入口。需要 electron 的能力（safeStorage 加密、PDF 预览窗口）
 * 由组合根经 CommunityCapabilities 注入，本包不 import electron（ADR 0012）。
 */
import type { WorkbenchNamespaces } from '@workbench/contracts/surface'
import type { CommunityService as CommunityNs } from './community.service.ts'

declare module '@workbench/contracts/surface' {
  interface WorkbenchNamespaces {
    community: CommunityNs
  }
}

export type { WorkbenchNamespaces }
export { CommunityService, type CommunityCapabilities } from './community.service.ts'
export { COMMUNITY_DDL } from './community-schema.ts'
