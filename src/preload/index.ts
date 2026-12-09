import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type InitialState, type WorkbenchApi } from '@shared/api'

const api: WorkbenchApi = {
  platform: process.platform,
  initial: ipcRenderer.sendSync(IPC.initial) as InitialState,

  app: {
    snapshot: () => ipcRenderer.invoke(IPC.snapshot),
    reset: () => ipcRenderer.invoke(IPC.reset),
    info: () => ipcRenderer.invoke(IPC.info),
    openExternal: (url) => ipcRenderer.invoke(IPC.openExternal, url),
  },
  appearance: {
    set: (patch) => ipcRenderer.invoke(IPC.appearanceSet, patch),
  },
  modules: {
    set: (state) => ipcRenderer.invoke(IPC.modulesSet, state),
  },
  layout: {
    set: (patch) => ipcRenderer.invoke(IPC.layoutSet, patch),
  },
  documents: {
    create: (input) => ipcRenderer.invoke(IPC.docsCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.docsUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.docsRemove, id),
  },
  tags: {
    create: (input) => ipcRenderer.invoke(IPC.tagsCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.tagsUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.tagsRemove, id),
  },
  crm: {
    session: () => ipcRenderer.invoke(IPC.crmSession),
    login: () => ipcRenderer.invoke(IPC.crmLogin),
    setCredentials: (input) => ipcRenderer.invoke(IPC.crmCredentialsSet, input),
    tasks: (period) => ipcRenderer.invoke(IPC.crmTasks, period),
    overtime: (period) => ipcRenderer.invoke(IPC.crmOvertime, period),
    weekHours: (input) => ipcRenderer.invoke(IPC.crmWeekHours, input),
    fillHours: (input) => ipcRenderer.invoke(IPC.crmFillHours, input),
    unsubmitted: (input) => ipcRenderer.invoke(IPC.crmUnsubmitted, input),
  },
  window: {
    minimize: () => ipcRenderer.send(IPC.windowMinimize),
    toggleMaximize: () => ipcRenderer.send(IPC.windowToggleMaximize),
    close: () => ipcRenderer.send(IPC.windowClose),
    isMaximized: () => ipcRenderer.invoke(IPC.windowIsMaximized),
    onMaximizedChange: (listener) => {
      const handler = (_event: unknown, maximized: boolean): void => listener(maximized)
      ipcRenderer.on(IPC.windowMaximized, handler)
      return () => ipcRenderer.off(IPC.windowMaximized, handler)
    },
  },
}

contextBridge.exposeInMainWorld('workbench', api)
