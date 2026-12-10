/** 数据服务的唯一声明：命名空间即主进程里的服务类，渲染侧类型从这里推出来。 */
import type { InitialState } from '@shared/appearance'
import type { IsEventMethod } from '@shared/ipc'
import type { WorkbenchDb } from '../db'
import type { Settings } from '../settings'
import type { Store } from '../store'
import { AppService } from './app.service'
import { CommunityService } from './community.service'
import { CrmService } from './crm.service'
import { DocumentsService, TagsService } from './documents.service'
import type { Emit } from './emit'
import { PlmService } from './plm.service'
import { ProxyService } from './proxy.service'
import { AppearanceService, LayoutService, ModulesService, OverviewService } from './shell.service'
import { WindowService } from './window.service'

export interface DataServiceDeps {
  store: Store
  settings: Settings
  db: WorkbenchDb
  /** 按命名空间绑定的事件发送器：services → services:event:*。 */
  emit: (ns: string) => Emit
}

/** 建一次数据服务：每个命名空间一个类，方法名即通道名。 */
export function createDataService(deps: DataServiceDeps) {
  const { settings, db } = deps
  return {
    app: new AppService(deps.store),
    appearance: new AppearanceService(settings),
    modules: new ModulesService(settings),
    layout: new LayoutService(settings),
    overview: new OverviewService(settings),
    documents: new DocumentsService(deps.store),
    tags: new TagsService(deps.store),
    crm: new CrmService(db),
    services: new PlmService(deps.emit('services'), db),
    proxy: new ProxyService(db),
    community: new CommunityService(deps.emit('community'), db),
    window: new WindowService(),
  }
}

export type DataService = ReturnType<typeof createDataService>

/**
 * 渲染侧看到的一个命名空间：公共方法经 invoke 走一趟，返回值一律变成 Promise；
 * on* 是订阅，原样保留（返回取消函数）。private / # 成员不进 keyof，自然被滤掉。
 */
type Surface<T> = {
  [K in keyof T]: K extends string
    ? IsEventMethod<K> extends true
      ? T[K]
      : T[K] extends (...args: infer A) => infer R
        ? (...args: A) => Promise<Awaited<R>>
        : T[K]
    : T[K]
}

/** 渲染进程看到的能力面：命名空间与方法都从上面的类推出来，没有第二份声明。 */
export type WorkbenchSurface = { platform: string; initial: InitialState } & {
  [N in keyof DataService]: Surface<DataService[N]>
}
