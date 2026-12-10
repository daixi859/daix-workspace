import { BrowserWindow, ipcMain, shell } from 'electron'
import {
  IPC,
  type CommunityConfigInput,
  type CrmCredentialsInput,
  type CrmResult,
  type CrmSessionInfo,
  type FillHoursInput,
  type HoursPeriod,
  type InitialState,
  type IterationPeriod,
  type PlmPaths,
  type PlmVersion,
  type PostQuery,
  type ProxyData,
  type PullRequest,
  type Service,
  type ServicesState,
} from '@shared/api'
import { settings } from './settings'
import { Store } from './store'
import { applyAppearance } from './window'
import { CrmError, clearCrmSession, crmSessionState, ensureCrmLogin } from './services/crm-client'
import { credentialsStatus, saveCredentials } from './services/crm-credentials'
import { fetchIterationTasks } from './services/crm-tasks'
import {
  completeTask,
  fetchUnsubmitted,
  fetchWeekHours,
  fillWorkHours,
  submitWorkHours,
} from './services/crm-workhour'
import { CommunityError } from './services/community-client'
import { configInfo, saveConfig } from './services/community-config'
import { cancelPull, pullState, startPull } from './services/community-pull'
import { postDetail, queryPosts, stats as communityStats } from './services/community-store'
import { fetchOvertimeSummary } from './services/dingtalk-overtime'
import { sampleStats, serviceRunner } from './services/plm-runner'
import { loadPaths, loadServicesState, savePaths, saveServicesState } from './services/plm-config'
import { scanServices } from './services/plm-scan'
import { importFromProjects, loadProxy, saveProxy, syncToProjects } from './services/proxy-store'

function currentWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

/** 结果信封：服务层抛错统一转成结构，渲染端按字段分流，不需要 try/catch。CRM、服务管理与社群共用。 */
async function opResult<T>(run: () => Promise<T>): Promise<CrmResult<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    if (error instanceof CrmError || error instanceof CommunityError) {
      return {
        ok: false,
        message: error.message,
        unauthenticated: error.unauthenticated,
        needsSetup: error.needsSetup,
      }
    }
    return { ok: false, message: error instanceof Error ? error.message : String(error) }
  }
}

function crmSessionInfo(): CrmSessionInfo {
  const state = crmSessionState()
  const status = credentialsStatus()
  return {
    loggedIn: Boolean(state.authorization),
    userName: state.userInfo?.userName ?? '',
    userFullName: state.userInfo?.userFullName ?? '',
    crmAccountMasked: status.crmAccountMasked,
    crmAccount: status.crmAccount,
    dingtalkMcpUrl: status.dingtalkMcpUrl,
    hasCredentials: status.hasCredentials,
    hasDingtalkMcpUrl: status.hasDingtalkMcpUrl,
  }
}

export function registerIpc(): void {
  const store = new Store()

  ipcMain.on(IPC.initial, (event) => {
    event.returnValue = settings.initial() satisfies InitialState
  })

  ipcMain.handle(IPC.snapshot, () => store.snapshot())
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
  ipcMain.handle(IPC.overviewSet, (_event, state) => settings.setOverview(state))

  ipcMain.handle(IPC.docsCreate, (_event, input) => store.createDoc(input))
  ipcMain.handle(IPC.docsUpdate, (_event, id, patch) => store.updateDoc(id, patch))
  ipcMain.handle(IPC.docsRemove, (_event, id) => store.removeDoc(id))

  ipcMain.handle(IPC.tagsCreate, (_event, input) => store.createTag(input))
  ipcMain.handle(IPC.tagsUpdate, (_event, id, patch) => store.updateTag(id, patch))
  ipcMain.handle(IPC.tagsRemove, (_event, id) => store.removeTag(id))

  // ── CRM 模块 ──────────────────────────────────────────
  ipcMain.handle(IPC.crmSession, () => crmSessionInfo())

  ipcMain.handle(IPC.crmLogin, () =>
    opResult(async () => {
      await ensureCrmLogin()
      return crmSessionInfo()
    }),
  )

  ipcMain.handle(
    IPC.crmCredentialsSet,
    async (_event, input: CrmCredentialsInput): Promise<CrmResult<CrmSessionInfo>> => {
      try {
        await saveCredentials(input)
      } catch (error) {
        return {
          ok: false,
          message: '保存凭证失败：' + (error instanceof Error ? error.message : String(error)),
        }
      }
      // 凭证变了就清掉旧会话，确保用新凭证重新登录
      clearCrmSession()
      // 保存后立刻尝试登录；失败不阻塞保存，界面会展示原因
      let message: string | undefined
      try {
        await ensureCrmLogin()
      } catch (error) {
        message = error instanceof Error ? error.message : String(error)
      }
      return { ok: true, data: crmSessionInfo(), message }
    },
  )

  ipcMain.handle(IPC.crmTasks, (_event, period: IterationPeriod) =>
    opResult(() => fetchIterationTasks(period)),
  )

  ipcMain.handle(IPC.crmOvertime, (_event, period: HoursPeriod) =>
    opResult(() => fetchOvertimeSummary(period)),
  )

  ipcMain.handle(IPC.crmWeekHours, (_event, input: { startDay: string; endDay: string }) =>
    opResult(() => fetchWeekHours(input.startDay, input.endDay)),
  )

  ipcMain.handle(IPC.crmFillHours, (_event, input: FillHoursInput) =>
    opResult(() => fillWorkHours(input)),
  )

  ipcMain.handle(IPC.crmUnsubmitted, (_event, input: { startDate: string; endDate: string }) =>
    opResult(() => fetchUnsubmitted(input.startDate, input.endDate)),
  )
  ipcMain.handle(IPC.crmSubmitWorkHours, (_event, oids: string[]) =>
    opResult(() => submitWorkHours(oids)),
  )
  ipcMain.handle(IPC.crmCompleteTask, (_event, input: { oid: string; otype: string }) =>
    opResult(() => completeTask(input.oid, input.otype)),
  )

  // ── 服务管理模块 ──────────────────────────────────────
  ipcMain.handle(IPC.servicesScan, (_event, version: PlmVersion) => scanServices(version))

  ipcMain.handle(IPC.servicesStart, (_event, service: Service) =>
    opResult(async () => {
      serviceRunner.start(service)
      return null
    }),
  )
  ipcMain.handle(IPC.servicesStop, (_event, serviceKey: string) => serviceRunner.stop(serviceKey))
  ipcMain.handle(IPC.servicesStopAll, () => serviceRunner.stopAll())
  ipcMain.handle(IPC.servicesLogs, (_event, serviceKey: string) => serviceRunner.dump(serviceKey))
  ipcMain.handle(IPC.servicesStats, () => sampleStats())

  ipcMain.handle(IPC.servicesPaths, () => loadPaths())
  ipcMain.handle(IPC.servicesPathsSet, (_event, input: PlmPaths) => savePaths(input))
  ipcMain.handle(IPC.servicesState, () => loadServicesState())
  ipcMain.handle(IPC.servicesStateSet, (_event, state: ServicesState) => saveServicesState(state))

  ipcMain.handle(IPC.proxyLoad, () => loadProxy())
  ipcMain.handle(IPC.proxySave, (_event, data: ProxyData) => saveProxy(data))
  ipcMain.handle(IPC.proxyImport, () =>
    opResult(async () => {
      const data = importFromProjects()
      if (!data)
        throw new Error(
          '项目目录下未找到 proxy-url-list-new.json — 先到 设置 → 服务管理 配置 v20 项目路径',
        )
      return data
    }),
  )
  ipcMain.handle(IPC.proxySync, () =>
    opResult(async () => {
      const { synced, failed } = syncToProjects()
      if (failed > 0) throw new Error('同步完成：' + synced + ' 个成功，' + failed + ' 个失败')
      return synced
    }),
  )

  // ── 里海的朋友们模块 ──────────────────────────────────
  ipcMain.handle(IPC.communityStats, () => communityStats())
  ipcMain.handle(IPC.communityList, (_event, query: PostQuery) => queryPosts(query))
  ipcMain.handle(IPC.communityDetail, (_event, id: string) => postDetail(id))
  ipcMain.handle(IPC.communityConfig, () => configInfo())
  ipcMain.handle(IPC.communityConfigSet, (_event, input: CommunityConfigInput) =>
    opResult(() => saveConfig(input)),
  )
  ipcMain.handle(IPC.communityPull, (_event, request: PullRequest) =>
    opResult(async () => {
      await startPull(request)
      return null
    }),
  )
  ipcMain.handle(IPC.communityPullCancel, () => cancelPull())
  ipcMain.handle(IPC.communityPullState, () => pullState())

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
