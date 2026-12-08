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
  tasks: {
    create: (input) => ipcRenderer.invoke(IPC.tasksCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.tasksUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.tasksRemove, id),
  },
  projects: {
    create: (input) => ipcRenderer.invoke(IPC.projectsCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.projectsUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.projectsRemove, id),
  },
  documents: {
    create: (input) => ipcRenderer.invoke(IPC.docsCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.docsUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.docsRemove, id),
  },
  members: {
    create: (input) => ipcRenderer.invoke(IPC.membersCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.membersUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.membersRemove, id),
  },
  tags: {
    create: (input) => ipcRenderer.invoke(IPC.tagsCreate, input),
    update: (id, patch) => ipcRenderer.invoke(IPC.tagsUpdate, id, patch),
    remove: (id) => ipcRenderer.invoke(IPC.tagsRemove, id),
  },
  taskViews: {
    create: (input) => ipcRenderer.invoke(IPC.taskViewsCreate, input),
    remove: (id) => ipcRenderer.invoke(IPC.taskViewsRemove, id),
  },
  projectViews: {
    create: (input) => ipcRenderer.invoke(IPC.projectViewsCreate, input),
    remove: (id) => ipcRenderer.invoke(IPC.projectViewsRemove, id),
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
