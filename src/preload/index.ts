/** 预加载脚本：按主进程给的能力清单现拼 window.workbench，不暴露 ipcRenderer。 */
import { contextBridge, ipcRenderer } from 'electron'
import type { InitialState } from '@workbench/contracts/appearance'
import { BOOTSTRAP, channel, eventChannel, isEvent } from '@workbench/contracts/ipc'

type Manifest = Record<string, string[]>

/** 订阅：onXxx → ns:event:xxx；返回取消监听函数。 */
function subscribe(ns: string, method: string) {
  return (listener: (payload: unknown) => void): (() => void) => {
    const name = eventChannel(ns, method.slice(2))
    const handler = (_event: unknown, payload: unknown): void => listener(payload)
    ipcRenderer.on(name, handler)
    return () => {
      ipcRenderer.off(name, handler)
    }
  }
}

function invoke(ns: string, method: string) {
  return (...args: unknown[]): Promise<unknown> => ipcRenderer.invoke(channel(ns, method), ...args)
}

const manifest = ipcRenderer.sendSync(BOOTSTRAP.manifest) as Manifest
const api: Record<string, Record<string, unknown>> = {}
for (const [ns, methods] of Object.entries(manifest)) {
  const group: Record<string, unknown> = {}
  for (const method of methods) {
    group[method] = isEvent(method) ? subscribe(ns, method) : invoke(ns, method)
  }
  api[ns] = group
}

contextBridge.exposeInMainWorld('workbench', {
  platform: process.platform,
  initial: ipcRenderer.sendSync(BOOTSTRAP.initial) as InitialState,
  ...api,
})
