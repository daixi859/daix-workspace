/** 领域对象：与主进程、预加载、渲染进程共享的纯类型。 */

export const MODULE_IDS = ['overview', 'crm', 'docs', 'services', 'settings'] as const
export type ModuleId = (typeof MODULE_IDS)[number]

export type TagColor = 'slate' | 'red' | 'amber' | 'green' | 'teal' | 'blue' | 'violet'

/** 标签：全工作台共享的分类标记。 */
export interface Tag {
  id: string
  name: string
  color: TagColor
}

/** 文档：一篇 Markdown 文档，或一个文件夹；按树组织。 */
export interface Doc {
  id: string
  title: string
  parentId: string | null
  kind: 'folder' | 'doc'
  content: string
  tagIds: string[]
  createdAt: string
  updatedAt: string
  order: number
}

export interface Snapshot {
  documents: Doc[]
  tags: Tag[]
}

// ── CRM 模块 ────────────────────────────────────────────

/** CRM 结果信封：登录态与配置问题不抛异常，统一进结构让界面分流。 */
export interface CrmResult<T> {
  ok: boolean
  message?: string
  /** 登录态失效或未保存账号。 */
  unauthenticated?: boolean
  /** 缺少必要配置（CRM 账号 / 钉钉考勤 MCP 地址）。 */
  needsSetup?: boolean
  data?: T
}

/** CRM 集成配置；密码留空表示保留已保存的密码。 */
export interface CrmCredentialsInput {
  crmAccount: string
  crmPassword: string
  dingtalkMcpUrl: string
}

/** 登录态与配置状态；密码与令牌不出主进程。 */
export interface CrmSessionInfo {
  loggedIn: boolean
  userName: string
  userFullName: string
  crmAccountMasked: string
  /** 已保存的完整账号，供设置页回填，避免再次保存时被当成空输入。 */
  crmAccount: string
  /** 已保存的钉钉考勤 MCP 地址，供设置页回填。 */
  dingtalkMcpUrl: string
  hasCredentials: boolean
  hasDingtalkMcpUrl: boolean
}

/** 迭代周期：每月 21 日 ~ 次月 20 日，任务按计划开始时间落周期。 */
export interface IterationPeriod {
  startTime: string
  endTime: string
}

/** 工时月账期：上月 26 日 ~ 本月 25 日，工时与加班按它统计。 */
export interface HoursPeriod {
  startDate: string
  endDate: string
}

/** CRM 迭代任务。 */
export interface CrmTask {
  oid: string
  otype: string
  objectNumber: string
  name: string
  lifecycle: string
  done: boolean
  planStart: string
  planEnd: string
  /** 今天落在计划工期之内。 */
  current: boolean
  estimatehour: number
  actualhour: number
  /** 需求/项目引用；工时登记树用它的 oid 做父节点。 */
  refOid: string
  refOtype: string
  refName: string
}

export type OvertimeStatus =
  | 'ot' // 有加班
  | 'rest' // 休息日（可带当天加班分钟）
  | 'incomplete' // 工作日无任何有效打卡
  | 'pending' // 还没到的那天
  | 'none' // 有打卡但没超过起算线
  | 'error' // 当天考勤拉取失败

export interface OvertimeDay {
  date: string
  minutes: number
  status: OvertimeStatus
  firstCheckIn: string | null
  lastCheckOut: string | null
  workday: boolean
}

export interface OvertimeSummary {
  startDate: string
  endDate: string
  totalMinutes: number
  /** 差值 = 工作日 × 1h − 已加班；负数表示多加。 */
  remainingMinutes: number
  days: OvertimeDay[]
}

/** 工时登记（周）里的任务行，来自 queryTaskByWorkItemType 与登记单详情的合并。 */
export interface WorkHourTask {
  oid: string
  name: string
  parentOid: string
  parentName: string
  number: string
  scheduleStartDate: string
  scheduleFinishDate: string
  estimateHour: number
  /** 已提交累计。 */
  registerHourSum: number
  /** 本周登记单中的行值。 */
  registerHour: number
  completionrate: number
  taskState: string
}

export interface WeekHoursInfo {
  startDay: string
  endDay: string
  registerOid: string | null
  tasks: WorkHourTask[]
}

export interface FillHoursItem {
  taskId: string
  /** 本周该任务的登记工时（绝对值）：提交时替换行值，不是在原值上累加。 */
  hours: number
  /** 填写成功后把任务标记为已完成。 */
  complete: boolean
}

/** 一次填工时请求：目标周区间 + 若干任务的新增工时。 */
export interface FillHoursInput {
  startDay: string
  endDay: string
  items: FillHoursItem[]
  /** 任务不在本周调度时的兜底载荷来源（迭代任务行）。 */
  fallbackTasks?: CrmTask[]
}

export interface FillHoursResultItem {
  taskId: string
  name: string
  status: 'filled' | 'completed' | 'skipped' | 'failed'
  message: string
}

export interface FillHoursResult {
  mode: 'create' | 'update' | 'none'
  items: FillHoursResultItem[]
}

// ── 服务管理模块 ────────────────────────────────────────

/** 通用结果信封：与 CrmResult 同构，给非 CRM 的可失败操作复用。 */
export type OpResult<T> = CrmResult<T>

/** PLM 版本：v20 与 v11 两代，各自有项目路径与服务列表；v11 固定用 node 18 启动。 */
export type PlmVersion = 'v20' | 'v11'

/** 服务实例：项目 package.json 里一个 serve 脚本对应的可启动进程。 */
export interface Service {
  version: PlmVersion
  /** 服务名：serve: 后缀或 --name= 旗标。 */
  name: string
  /** package.json 里的脚本名。 */
  key: string
  /** 启动命令（npm run <key>）。 */
  cmd: string
  /** --port= 旗标提取的端口；serve-rpm 固定 8088。 */
  port: string
  /** 所属项目的目录名。 */
  project: string | null
  /** 项目根目录（正斜杠）。 */
  projectPath: string
  /** 全局唯一键：项目路径 + 脚本名（+ 服务名）。 */
  serviceKey: string
  selected: boolean
  /** 多个项目里出现同名服务时标记。 */
  isDuplicate: boolean
}

export interface LogLine {
  time: string
  msg: string
}

/** 系统资源占用，百分比 0~100。 */
export interface ServiceStats {
  cpu: number
  mem: number
}

/** 一个版本槽位的界面状态：当前查看与勾选待启动的服务。 */
export interface PlmVersionState {
  currentServiceKey: string
  selectedServiceKeys: string[]
}

/** 服务管理模块的持久化状态：版本、页签与各版本槽位。 */
export interface ServicesState {
  version: PlmVersion
  tab: 'logs' | 'proxy'
  versions: Record<PlmVersion, PlmVersionState>
}

/** 按版本配置的 PLM 项目根目录列表。 */
export interface PlmPaths {
  v20: string[]
  v11: string[]
}

/** 代理条目：路由 KEY 到目标 URL 的映射；锁定后不随主机切换。 */
export interface ProxyEntry {
  key: string
  value: string
  locked: boolean
}

export interface ProxyData {
  /** 从条目 URL 提取的全部源主机。 */
  hosts: string[]
  entries: ProxyEntry[]
  selectedHostIndex: number
}
