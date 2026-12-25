/**
 * 数据服务的组合根：命名空间即服务类，服务类分散在各包的 host 入口。
 * 渲染侧的类型不再从这里推（ADR 0012 的声明合并），这里只负责装配。
 */
import type { WorkbenchDb } from '@workbench/host/db'
import type { Emit } from '@workbench/host/emit'
import type { Settings } from '../settings'
import { DocumentsService, TagsService, type Store } from '@workbench/module-docs/host'
import { CrmService, type CrmCapabilities } from '@workbench/module-crm/host'
import { PlmService, ProxyService } from '@workbench/module-services/host'
import { CommunityService, type CommunityCapabilities } from '@workbench/module-community/host'
import { AppService } from './app.service'
import { AppearanceService, ModulesService, OverviewService } from './shell.service'
import { WindowService } from './window.service'

/** 需要 electron 的能力：由 index.ts 实现，模块包只声明接口（ADR 0012）。 */
export interface DataServiceCapabilities {
  crm: CrmCapabilities
  community: CommunityCapabilities
}

export interface DataServiceDeps {
  store: Store
  settings: Settings
  db: WorkbenchDb
  /** 按命名空间绑定的事件发送器：services → services:event:*。 */
  emit: (ns: string) => Emit
  capabilities: DataServiceCapabilities
}

/** 建一次数据服务：每个命名空间一个类，方法名即通道名。 */
export function createDataService(deps: DataServiceDeps) {
  const { settings, db, capabilities } = deps
  return {
    app: new AppService(deps.store),
    appearance: new AppearanceService(settings),
    modules: new ModulesService(settings),
    overview: new OverviewService(settings),
    documents: new DocumentsService(deps.store),
    tags: new TagsService(deps.store),
    crm: new CrmService(db, capabilities.crm),
    services: new PlmService(deps.emit('services'), db),
    proxy: new ProxyService(db),
    community: new CommunityService(deps.emit('community'), db, capabilities.community),
    window: new WindowService(),
  }
}

export type DataService = ReturnType<typeof createDataService>
