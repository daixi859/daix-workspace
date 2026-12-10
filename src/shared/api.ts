/** 主进程暴露给渲染进程的能力。预加载脚本按「一条消息一个方法」封装，不暴露 ipcRenderer。 */
import type { Appearance, LayoutState, ModulesState, OverviewState } from './appearance'
import type {
  CrmCredentialsInput,
  CrmResult,
  CrmSessionInfo,
  CrmTask,
  FillHoursInput,
  FillHoursResult,
  HoursPeriod,
  IterationPeriod,
  LogLine,
  OpResult,
  PlmPaths,
  PlmVersion,
  ProxyData,
  Service,
  ServiceStats,
  ServicesState,
  OvertimeSummary,
  UnsubmittedInfo,
  WeekHoursInfo,
} from './types'
import type { Doc, Snapshot, Tag } from './types'
import type {
  CommunityConfigInfo,
  CommunityConfigInput,
  CommunityStats,
  PostDetail,
  PostPage,
  PostQuery,
  PullRequest,
  PullState,
} from './types'

export type {
  Comment,
  CommunityConfigInfo,
  CommunityConfigInput,
  CommunityStats,
  PostDetail,
  PostPage,
  PostQuery,
  PullRequest,
  PullState,
} from './types'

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
  LogLine,
  OvertimeDay,
  OvertimeStatus,
  OvertimeSummary,
  PlmPaths,
  PlmVersion,
  ProxyData,
  Service,
  ServicesState,
  ServiceStats,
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
  overview: OverviewState
}

export interface WorkbenchApi {
  platform: string
  initial: InitialState
  app: {
    snapshot(): Promise<Snapshot>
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
  overview: {
    set(state: OverviewState): Promise<OverviewState>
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
    /** 区间内未提交送审的登记条数与待送审 oid。 */
    unsubmitted(input: { startDate: string; endDate: string }): Promise<CrmResult<UnsubmittedInfo>>
    /** 把工时记录批量提交送审；返回提交条数。 */
    submitWorkHours(oids: string[]): Promise<CrmResult<number>>
    /** 标记任务为已完成。 */
    completeTask(input: { oid: string; otype: string }): Promise<CrmResult<null>>
  }
  services: {
    /** 按版本扫描 PLM 项目里的服务。 */
    scan(version: PlmVersion): Promise<Service[]>
    /** 启动一个服务；spawn 失败走结果信封。 */
    start(service: Service): Promise<OpResult<null>>
    stop(serviceKey: string): Promise<void>
    stopAll(): Promise<void>
    /** 取某个服务的日志（主进程环形缓冲）。 */
    logs(serviceKey: string): Promise<LogLine[]>
    /** 系统资源占用（CPU / 内存百分比）。 */
    stats(): Promise<ServiceStats>
    /** PLM 项目路径配置。 */
    paths(): Promise<PlmPaths>
    setPaths(input: PlmPaths): Promise<PlmPaths>
    /** 模块界面状态：版本、页签、各版本槽位。 */
    state(): Promise<ServicesState>
    saveState(state: ServicesState): Promise<void>
    /** 服务日志推送；返回取消监听函数。 */
    onLog(listener: (event: { serviceKey: string } & LogLine) => void): () => void
    /** 服务进程退出推送。 */
    onExit(listener: (event: { serviceKey: string; code: number | null }) => void): () => void
  }
  proxy: {
    load(): Promise<ProxyData>
    save(data: ProxyData): Promise<void>
    /** 从 v20 项目目录导入 proxy-url-list-new.json；找不到走结果信封。 */
    importFromProjects(): Promise<OpResult<ProxyData>>
    /** 把条目同步写回所有 v20 项目；返回成功写入的项目数。 */
    sync(): Promise<OpResult<number>>
  }
  community: {
    /** 归档概况：动态数、评论数、待补全评论的动态数、上次拉取时间。 */
    stats(): Promise<CommunityStats>
    /** 分页查询动态。 */
    list(query: PostQuery): Promise<PostPage>
    /** 一条动态与它的全部评论。 */
    detail(id: string): Promise<PostDetail | null>
    /** 配置状态；Cookie 不出主进程。 */
    config(): Promise<CommunityConfigInfo>
    /** 保存配置；Cookie 留空表示保留已保存的。 */
    saveConfig(input: CommunityConfigInput): Promise<CrmResult<CommunityConfigInfo>>
    /** 发起拉取；未配置或已有拉取在进行时走结果信封。 */
    pull(request: PullRequest): Promise<CrmResult<null>>
    cancelPull(): Promise<void>
    pullState(): Promise<PullState>
    /** 拉取进度推送；返回取消监听函数。 */
    onPull(listener: (state: PullState) => void): () => void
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
  info: 'app:info',
  appearanceSet: 'appearance:set',
  modulesSet: 'modules:set',
  layoutSet: 'layout:set',
  overviewSet: 'overview:set',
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
  crmSubmitWorkHours: 'crm:submit-work-hours',
  crmCompleteTask: 'crm:complete-task',
  servicesScan: 'services:scan',
  servicesStart: 'services:start',
  servicesStop: 'services:stop',
  servicesStopAll: 'services:stop-all',
  servicesLogs: 'services:logs',
  servicesStats: 'services:stats',
  servicesPaths: 'services:paths',
  servicesPathsSet: 'services:paths:set',
  servicesState: 'services:state',
  servicesStateSet: 'services:state:set',
  servicesLog: 'services:log',
  servicesExit: 'services:exit',
  proxyLoad: 'proxy:load',
  proxySave: 'proxy:save',
  proxyImport: 'proxy:import',
  proxySync: 'proxy:sync',
  communityStats: 'community:stats',
  communityList: 'community:list',
  communityDetail: 'community:detail',
  communityConfig: 'community:config',
  communityConfigSet: 'community:config:set',
  communityPull: 'community:pull',
  communityPullCancel: 'community:pull:cancel',
  communityPullState: 'community:pull:state',
  communityPullEvent: 'community:pull:event',
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximized: 'window:maximized',
  openExternal: 'app:open-external',
} as const
