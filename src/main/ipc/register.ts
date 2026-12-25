/** 唯一的注册点：通道名由命名空间与方法名现算，方法签名由服务类承担。 */
import { ipcMain } from 'electron'
import type { InitialState } from '@workbench/contracts/appearance'
import { BOOTSTRAP, channel, isEvent } from '@workbench/contracts/ipc'
import type { DataService } from '../data-service'
import { manifestOf, methodNames } from './manifest'

type Handler = (...args: unknown[]) => unknown

export function registerIpc(api: DataService, initial: () => InitialState): void {
  // 预加载启动时要同步取到能力清单与初始状态
  ipcMain.on(BOOTSTRAP.manifest, (event) => {
    event.returnValue = manifestOf(api)
  })
  ipcMain.on(BOOTSTRAP.initial, (event) => {
    event.returnValue = initial()
  })

  for (const [ns, instance] of Object.entries(api) as Array<[string, object]>) {
    for (const method of methodNames(instance)) {
      // on* 是订阅：主进程不实现，预加载把它接到事件通道上
      if (isEvent(method)) continue
      const run = (instance as Record<string, Handler>)[method]
      ipcMain.handle(channel(ns, method), (_event, ...args: unknown[]) => run.apply(instance, args))
    }
  }
}
