import { BrowserWindow, ipcMain, shell } from 'electron'
import {
  IPC,
  type CrmCredentialsInput,
  type CrmResult,
  type CrmSessionInfo,
  type FillHoursInput,
  type HoursPeriod,
  type InitialState,
  type IterationPeriod,
} from '@shared/api'
import { settings } from './settings'
import { Store } from './store'
import { applyAppearance } from './window'
import {
  CrmError,
  clearCrmSession,
  crmSessionState,
  ensureCrmLogin,
} from './services/crm-client'
import { credentialsStatus, saveCredentials } from './services/crm-credentials'
import { fetchIterationTasks } from './services/crm-tasks'
import {
  fetchUnsubmittedCount,
  fetchWeekHours,
  fillWorkHours,
} from './services/crm-workhour'
import { fetchOvertimeSummary } from './services/dingtalk-overtime'

function currentWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

/** 服务层抛错统一转成结果信封，渲染端按字段分流，不需要 try/catch。 */
async function crmResult<T>(run: () => Promise<T>): Promise<CrmResult<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    if (error instanceof CrmError) {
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

  // ── CRM 模块 ──────────────────────────────────────────
  ipcMain.handle(IPC.crmSession, () => crmSessionInfo())

  ipcMain.handle(IPC.crmLogin, () =>
    crmResult(async () => {
      await ensureCrmLogin()
      return crmSessionInfo()
    }),
  )

  ipcMain.handle(IPC.crmCredentialsSet, async (_event, input: CrmCredentialsInput): Promise<CrmResult<CrmSessionInfo>> => {
    try {
      await saveCredentials(input)
    } catch (error) {
      return { ok: false, message: '保存凭证失败：' + (error instanceof Error ? error.message : String(error)) }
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
  })

  ipcMain.handle(IPC.crmTasks, (_event, period: IterationPeriod) =>
    crmResult(() => fetchIterationTasks(period)),
  )

  ipcMain.handle(IPC.crmOvertime, (_event, period: HoursPeriod) =>
    crmResult(() => fetchOvertimeSummary(period)),
  )

  ipcMain.handle(IPC.crmWeekHours, (_event, input: { startDay: string; endDay: string }) =>
    crmResult(() => fetchWeekHours(input.startDay, input.endDay)),
  )

  ipcMain.handle(
    IPC.crmFillHours,
    (_event, input: FillHoursInput) => crmResult(() => fillWorkHours(input)),
  )

  ipcMain.handle(IPC.crmUnsubmitted, (_event, input: { startDate: string; endDate: string }) =>
    crmResult(() => fetchUnsubmittedCount(input.startDate, input.endDate)),
  )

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
