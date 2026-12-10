import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC,
  type InitialState,
  type LogLine,
  type PullState,
  type WorkbenchApi,
} from '@shared/api'

const api: WorkbenchApi = {
  platform: process.platform,
  initial: ipcRenderer.sendSync(IPC.initial) as InitialState,

  app: {
    snapshot: () => ipcRenderer.invoke(IPC.snapshot),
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
  overview: {
    set: (state) => ipcRenderer.invoke(IPC.overviewSet, state),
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
    submitWorkHours: (oids) => ipcRenderer.invoke(IPC.crmSubmitWorkHours, oids),
    completeTask: (input) => ipcRenderer.invoke(IPC.crmCompleteTask, input),
  },
  services: {
    scan: (version) => ipcRenderer.invoke(IPC.servicesScan, version),
    start: (service) => ipcRenderer.invoke(IPC.servicesStart, service),
    stop: (serviceKey) => ipcRenderer.invoke(IPC.servicesStop, serviceKey),
    stopAll: () => ipcRenderer.invoke(IPC.servicesStopAll),
    logs: (serviceKey) => ipcRenderer.invoke(IPC.servicesLogs, serviceKey),
    stats: () => ipcRenderer.invoke(IPC.servicesStats),
    paths: () => ipcRenderer.invoke(IPC.servicesPaths),
    setPaths: (input) => ipcRenderer.invoke(IPC.servicesPathsSet, input),
    state: () => ipcRenderer.invoke(IPC.servicesState),
    saveState: (state) => ipcRenderer.invoke(IPC.servicesStateSet, state),
    onLog: (listener) => {
      const handler = (_event: unknown, payload: { serviceKey: string } & LogLine): void =>
        listener(payload)
      ipcRenderer.on(IPC.servicesLog, handler)
      return () => ipcRenderer.off(IPC.servicesLog, handler)
    },
    onExit: (listener) => {
      const handler = (
        _event: unknown,
        payload: { serviceKey: string; code: number | null },
      ): void => listener(payload)
      ipcRenderer.on(IPC.servicesExit, handler)
      return () => ipcRenderer.off(IPC.servicesExit, handler)
    },
  },
  proxy: {
    load: () => ipcRenderer.invoke(IPC.proxyLoad),
    save: (data) => ipcRenderer.invoke(IPC.proxySave, data),
    importFromProjects: () => ipcRenderer.invoke(IPC.proxyImport),
    sync: () => ipcRenderer.invoke(IPC.proxySync),
  },
  community: {
    stats: () => ipcRenderer.invoke(IPC.communityStats),
    list: (query) => ipcRenderer.invoke(IPC.communityList, query),
    detail: (id) => ipcRenderer.invoke(IPC.communityDetail, id),
    config: () => ipcRenderer.invoke(IPC.communityConfig),
    saveConfig: (input) => ipcRenderer.invoke(IPC.communityConfigSet, input),
    pull: (request) => ipcRenderer.invoke(IPC.communityPull, request),
    cancelPull: () => ipcRenderer.invoke(IPC.communityPullCancel),
    pullState: () => ipcRenderer.invoke(IPC.communityPullState),
    onPull: (listener) => {
      const handler = (_event: unknown, state: PullState): void => listener(state)
      ipcRenderer.on(IPC.communityPullEvent, handler)
      return () => ipcRenderer.off(IPC.communityPullEvent, handler)
    },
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
