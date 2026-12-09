import { BrowserWindow, ipcMain, shell } from 'electron'
import { IPC, type InitialState } from '@shared/api'
import { settings } from './settings'
import { Store } from './store'
import { applyAppearance } from './window'

function currentWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

export function registerIpc(): void {
  const store = new Store()

  ipcMain.on(IPC.initial, (event) => {
    event.returnValue = settings.initial() satisfies InitialState
  })

  ipcMain.handle(IPC.snapshot, () => store.snapshot())
  ipcMain.handle(IPC.reset, () => store.reset())
  ipcMain.handle(IPC.info, () => ({
    version: process.env.npm_package_version ?? '0.1.0',
    electron: process.versions.electron,
    chromium: process.versions.chrome,
    node: process.versions.node,
    v8: process.versions.v8,
  }))

  ipcMain.handle(IPC.openExternal, async (_event, url: string) => {
    if (typeof url === 'string' && url.startsWith('https://')) await shell.openExternal(url)
  })

  ipcMain.handle(IPC.appearanceSet, (_event, patch) => {
    const appearance = settings.setAppearance(patch)
    applyAppearance(appearance)
    return appearance
  })

  ipcMain.handle(IPC.modulesSet, (_event, state) => settings.setModules(state))
  ipcMain.handle(IPC.layoutSet, (_event, patch) => settings.setLayout(patch))

  ipcMain.handle(IPC.docsCreate, (_event, input) => store.createDoc(input))
  ipcMain.handle(IPC.docsUpdate, (_event, id, patch) => store.updateDoc(id, patch))
  ipcMain.handle(IPC.docsRemove, (_event, id) => store.removeDoc(id))

  ipcMain.handle(IPC.tagsCreate, (_event, input) => store.createTag(input))
  ipcMain.handle(IPC.tagsUpdate, (_event, id, patch) => store.updateTag(id, patch))
  ipcMain.handle(IPC.tagsRemove, (_event, id) => store.removeTag(id))

  ipcMain.on(IPC.windowMinimize, () => currentWindow()?.minimize())
  ipcMain.on(IPC.windowToggleMaximize, () => {
    const win = currentWindow()
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  })
  ipcMain.on(IPC.windowClose, () => currentWindow()?.close())
  ipcMain.handle(IPC.windowIsMaximized, () => currentWindow()?.isMaximized() ?? false)
}
