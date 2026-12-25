/** 按命名空间绑定的事件发送器：services → services:event:*，只发主窗口。 */
import { BrowserWindow } from 'electron'
import { eventChannel } from '@workbench/contracts/ipc'
import type { Emit } from '@workbench/host/emit'

export function createEmit(ns: string): Emit {
  return (event, payload) => {
    BrowserWindow.getAllWindows()[0]?.webContents.send(eventChannel(ns, event), payload)
  }
}
