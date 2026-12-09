/** 主进程暴露给渲染进程的能力。预加载脚本按「一条消息一个方法」封装，不暴露 ipcRenderer。 */
import type { Appearance, LayoutState, ModulesState } from './appearance'
import type {
  CrmCredentialsInput,
  CrmResult,
  CrmSessionInfo,
  CrmTask,
  FillHoursInput,
  FillHoursResult,
  HoursPeriod,
  IterationPeriod,
  OvertimeSummary,
  WeekHoursInfo,
} from './types'
import type { Doc, Snapshot, Tag } from './types'

export type {
  CrmCredentialsInput,
  CrmResult,
  CrmSessionInfo,
  CrmTask,
  FillHoursInput,
  FillHoursItem,
  FillHoursResult,
  HoursPeriod,
  IterationPeriod,
  OvertimeDay,
  OvertimeStatus,
  OvertimeSummary,
  WeekHoursInfo,
  WorkHourTask,
} from './types'

export type NewDoc = Pick<Doc, 'title' | 'kind'> &
  Partial<Omit<Doc, 'id' | 'createdAt' | 'updatedAt'>>
export type DocPatch = Partial<Omit<Doc, 'id' | 'createdAt'>>
export type NewTag = Pick<Tag, 'name' | 'color'>

export interface AppInfo {
  version: string
  electron: string
  chromium: string
  node: string
  v8: string
}

export interface InitialState {
  appearance: Appearance
  modules: ModulesState
  layout: LayoutState
}

export interface WorkbenchApi {
  platform: string
  initial: InitialState
  app: {
    snapshot(): Promise<Snapshot>
    reset(): Promise<Snapshot>
    info(): Promise<AppInfo>
    openExternal(url: string): Promise<void>
  }
  appearance: {
    set(patch: Partial<Appearance>): Promise<Appearance>
  }
  modules: {
    set(state: ModulesState): Promise<ModulesState>
  }
  layout: {
    set(patch: Partial<LayoutState>): Promise<LayoutState>
  }
  documents: {
    create(input: NewDoc): Promise<Doc>
    update(id: string, patch: DocPatch): Promise<Doc>
    /** 删除一棵子树（含自身），返回被删的全部 id。 */
    remove(id: string): Promise<string[]>
  }
  tags: {
    create(input: NewTag): Promise<Tag>
    update(id: string, patch: Partial<Tag>): Promise<Tag>
    remove(id: string): Promise<void>
  }
  crm: {
    /** 登录态与配置状态；密码与令牌不出主进程。 */
    session(): Promise<CrmSessionInfo>
    /** 用已保存的凭证登录；失败时返回 ok=false 与原因。 */
    login(): Promise<CrmResult<CrmSessionInfo>>
    /** 保存集成配置；密码留空表示保留已保存的密码。 */
    setCredentials(input: CrmCredentialsInput): Promise<CrmResult<CrmSessionInfo>>
    /** 迭代周期（21~20）内的任务。 */
    tasks(period: IterationPeriod): Promise<CrmResult<CrmTask[]>>
    /** 工时月账期（26~25）的加班日明细。 */
    overtime(period: HoursPeriod): Promise<CrmResult<OvertimeSummary>>
    /** 一周内的工时填报状态（含登记单行值）。 */
    weekHours(input: { startDay: string; endDay: string }): Promise<CrmResult<WeekHoursInfo>>
    /** 把工时写进周登记单；可同时标记任务完成。 */
    fillHours(input: FillHoursInput): Promise<CrmResult<FillHoursResult>>
    /** 工时月账期内未提交的登记条数。 */
    unsubmitted(input: { startDate: string; endDate: string }): Promise<CrmResult<number>>
  }
  window: {
    minimize(): void
    toggleMaximize(): void
    close(): void
    isMaximized(): Promise<boolean>
    onMaximizedChange(listener: (maximized: boolean) => void): () => void
  }
}

/** IPC 通道名。主进程、预加载脚本共用这一份。 */
export const IPC = {
  initial: 'app:initial',
  snapshot: 'app:snapshot',
  reset: 'app:reset',
  info: 'app:info',
  appearanceSet: 'appearance:set',
  modulesSet: 'modules:set',
  layoutSet: 'layout:set',
  docsCreate: 'documents:create',
  docsUpdate: 'documents:update',
  docsRemove: 'documents:remove',
  tagsCreate: 'tags:create',
  tagsUpdate: 'tags:update',
  tagsRemove: 'tags:remove',
  crmSession: 'crm:session',
  crmLogin: 'crm:login',
  crmCredentialsSet: 'crm:credentials:set',
  crmTasks: 'crm:tasks',
  crmOvertime: 'crm:overtime',
  crmWeekHours: 'crm:week-hours',
  crmFillHours: 'crm:fill-hours',
  crmUnsubmitted: 'crm:unsubmitted',
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximized: 'window:maximized',
  openExternal: 'app:open-external',
} as const
