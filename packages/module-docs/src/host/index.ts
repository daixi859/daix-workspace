/**
 * 文档模块的主进程入口：导出命名空间与服务类，由组合根注入依赖并注册。
 * 演示数据与 Store 同住这里——它们都是文档与标签的内容（ADR 0012）。
 */
import type { WorkbenchNamespaces } from '@workbench/contracts/surface'
import type { DocumentsService as DocumentsNs, TagsService as TagsNs } from './documents.service.ts'

declare module '@workbench/contracts/surface' {
  interface WorkbenchNamespaces {
    documents: DocumentsNs
    tags: TagsNs
  }
}

export type { WorkbenchNamespaces }
export { DocumentsService, TagsService } from './documents.service.ts'
export { Store } from './store.ts'
export { DOCS_DDL } from './schema.ts'
