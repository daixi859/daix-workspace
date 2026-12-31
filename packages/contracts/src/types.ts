/** 领域对象：与主进程、预加载、渲染进程共享的纯类型。 */

/**
 * 模块标识。不再是字面量联合——模块各自成包后，契约包不该知道有哪些模块；
 * id 的唯一真相是各模块清单，合法性由外壳启动校验（registry）负责，见 ADR 0012。
 */
export type ModuleId = string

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

/** 新建文档：标题与类型必填，其余字段可选。 */
export type NewDoc = Pick<Doc, 'title' | 'kind'> &
  Partial<Omit<Doc, 'id' | 'createdAt' | 'updatedAt'>>

export type DocPatch = Partial<Omit<Doc, 'id' | 'createdAt'>>

export type NewTag = Pick<Tag, 'name' | 'color'>

/** 应用版本信息：设置 → 关于页展示。 */
export interface AppInfo {
  version: string
  electron: string
  chromium: string
  node: string
  v8: string
  /** 本机数据库文件（workbench.db）的绝对路径。 */
  storagePath: string
}

// ── CRM 模块 ────────────────────────────────────────────

/** 结果信封：登录态与配置问题不抛异常，统一进结构让界面分流；CRM、社群、服务实例与代理共用。 */
export interface OpResult<T> {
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

/** 计划任务的对象类型；登记单行没带 otype 时的兜底。 */
export const PLAN_TASK_OTYPE = 'ty.inteplm.ipd.CTyPlanTask'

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
  /** 工时记录自身的状态：review 审批中、complete 已审定，站内对这两种禁编；没有登记行时为空。 */
  state: string
}

export interface WeekHoursInfo {
  startDay: string
  endDay: string
  registerOid: string | null
  tasks: WorkHourTask[]
}

/** 区间内已登记但还没提交送审的工时记录（站内提交按钮红点同款口径）。 */
export interface UnsubmittedInfo {
  count: number
  /** 待送审的工时记录 oid，提交送审时原样回传。 */
  oids: string[]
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

/** PLM 版本：v20、v11 与 v20 后端；各有独立项目路径与服务列表，v11 固定用 node 18 启动。 */
export const PLM_VERSIONS = ['v20', 'v11', 'v20-backend'] as const
export type PlmVersion = (typeof PLM_VERSIONS)[number]

/** 服务实例：前端项目 package.json 里的 serve 脚本，或 v20 后端的 Maven 启动模块。 */
export interface Service {
  version: PlmVersion
  /** 服务名：serve: 后缀、--name= 旗标，或后端仓库的简称。 */
  name: string
  /** 前端是 package.json 里的脚本名；后端是 backend:<简称>。 */
  key: string
  /** 启动命令：前端 npm run <key>，后端 Maven spring-boot:run。 */
  cmd: string
  /** 编译命令：v20 后端是 Maven compile，前端是 npm run build:<服务名>（没有时回退 npm run build）；都没有时缺省。 */
  compileCmd?: string
  /** --port= 旗标提取的端口；serve-rpm 固定 8088，后端读本地配置。 */
  port: string
  /** 所属项目的目录名；v20 后端固定为「v20 后端」。 */
  project: string | null
  /** 项目根目录（正斜杠）；后端是启动模块目录。 */
  projectPath: string
  /** 全局唯一键：项目路径 + 脚本名（+ 服务名）。 */
  serviceKey: string
  selected: boolean
  /** 多个项目里出现同名服务时标记。 */
  isDuplicate: boolean
}

/** 一行服务日志：原始文本，可能带 ANSI SGR 颜色序列。 */
export interface LogLine {
  msg: string
  /** 覆盖式刷新段（进度条）：可被同服务的下一条刷新替换。 */
  progressive: boolean
}

/** 日志事件：progressive 表示本段是覆盖式刷新（进度条），渲染层应替换最近一条进度行。 */
export interface ServiceLogEvent {
  serviceKey: string
  msg: string
  progressive: boolean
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

/** 服务管理的页签：日志、代理配置、端口。 */
export const SERVICES_TABS = ['logs', 'proxy', 'ports'] as const
export type ServicesTab = (typeof SERVICES_TABS)[number]

/** 服务管理模块的持久化状态：版本、页签与各版本槽位。 */
export interface ServicesState {
  version: PlmVersion
  tab: ServicesTab
  versions: Record<PlmVersion, PlmVersionState>
}

/** 本机正在监听的 TCP 端口及其占用进程。 */
export interface ListeningPort {
  port: number
  pid: number
  /** 进程名；tasklist 里取不到时为空串。 */
  process: string
  /** 占用方是工作台自己（主进程或父进程），不能关闭。 */
  self: boolean
  /** 端口对应的服务：版本 · 项目 · 服务名；同端口多个服务用「、」连接。 */
  owner: string
}

/** 按版本配置的 PLM 项目根目录列表；v20 后端填各后端仓库的上一级目录。 */
export type PlmPaths = Record<PlmVersion, string[]>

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

// ── 里海的朋友们模块 ────────────────────────────────────

/** 动态类型：文本、问答、文章（含带标题的图文）。 */
export type PostKind = 'text' | 'question' | 'article'

export interface PostAuthor {
  id: string
  name: string
  avatar: string
  /** 社群内身份，如「圈主」；普通成员为空串。 */
  role: string
}

/** 问答动态里的提问块；回答就是动态正文。 */
export interface PostQuestion {
  asker: string
  askerAvatar: string
  title: string
  text: string
  images: string[]
}

export interface PostMedia {
  url: string
  /** 视频封面；图片为空串。 */
  cover: string
}

export interface PostAudio {
  url: string
  name: string
  duration: number | null
}

export interface PostFile {
  url: string
  name: string
  size: number | null
  downloads: number | null
}

/** PDF 预览请求：url 是默认下载链接，主进程取回文件后在独立窗口里显示。 */
export interface PdfPreviewInput {
  url: string
  name: string
}

/** 一条动态归档后的内容；界面只认这份结构，接口原始响应另存。 */
export interface PostData {
  kind: PostKind
  title: string
  /** 纯文本正文；没有富文本时显示它。 */
  text: string
  /** 富文本 HTML，渲染前经白名单净化。 */
  rich: string
  author: PostAuthor
  ipPlace: string
  question: PostQuestion | null
  images: PostMedia[]
  videos: PostMedia[]
  audios: PostAudio[]
  files: PostFile[]
  likes: number
  /** 点赞人昵称，按点赞先后。 */
  likeNames: string[]
  commentCount: number
  shares: number
  views: number
  /** 精选。 */
  chosen: boolean
  /** 公告。 */
  notice: boolean
}

export interface Post {
  id: string
  /** 发帖时间，YYYY-MM-DD HH:mm:ss。 */
  createdAt: string
  data: PostData
}

export interface CommentData {
  author: PostAuthor
  text: string
  /** 被回复人的昵称；不是回复时为空串。 */
  replyTo: string
  /** 楼中楼回复所属的顶层评论；顶层评论为 null。 */
  parentId: number | null
  likes: number
  /** 社群管理员或讲师的回复。 */
  teacher: boolean
  images: string[]
}

export interface Comment {
  id: number
  postId: string
  createdAt: string
  data: CommentData
}

export type SearchScope = 'all' | 'author' | 'content'
export type AttachmentFilter = 'any' | 'yes' | 'no'
export type KindFilter = 'all' | PostKind

/** 动态列表的一页查询。 */
export interface PostQuery {
  keyword: string
  scope: SearchScope
  attachment: AttachmentFilter
  kind: KindFilter
  page: number
  pageSize: number
}

export interface PostPage {
  total: number
  page: number
  pageSize: number
  hasMore: boolean
  posts: Post[]
  /** 卡片上的评论预览，按动态 id 取；最新在前。 */
  previews: Record<string, Comment[]>
}

export interface PostDetail {
  post: Post
  comments: Comment[]
}

export interface CommunityStats {
  posts: number
  comments: number
  /** 已存评论数少于评论数的动态数；拉取会补齐它们。 */
  pendingComments: number
  lastPullAt: string | null
  /** 归档里最早 / 最新一条动态的发布时间（YYYY-MM-DD HH:mm:ss）；还没有动态为 null。 */
  firstPostAt: string | null
  lastPostAt: string | null
}

export interface CommunityConfigInput {
  appId: string
  communityId: string
  /** 留空表示保留已保存的 Cookie。 */
  cookie: string
}

/** 配置状态；Cookie 不出主进程。 */
export interface CommunityConfigInfo {
  appId: string
  communityId: string
  hasCookie: boolean
}

export type PullMode = 'quick' | 'range' | 'full'

export interface PullRequest {
  mode: PullMode
  /** 区间拉取的起止日期（YYYY-MM-DD，含首尾两天）。 */
  startDate?: string
  endDate?: string
}

/** idle 表示本次启动后还没拉过。 */
export type PullStatus = 'idle' | 'running' | 'done' | 'failed' | 'cancelled'

/** 一次拉取的进度与结果；拉取在主进程后台进行，切走模块不中断。 */
export interface PullState {
  status: PullStatus
  mode: PullMode | null
  /** 正在拉动态列表，还是在给动态补全评论。 */
  phase: 'list' | 'comments' | null
  pages: number
  posts: number
  /** 补全过的动态数与取回的评论数。 */
  completed: number
  comments: number
  startedAt: string | null
  finishedAt: string | null
  /** 失败原因。 */
  message: string | null
}

/** 一次拉取的初始状态；主进程与渲染层共用，避免两处各写一份。 */
export function createPullState(): PullState {
  return {
    status: 'idle',
    mode: null,
    phase: null,
    pages: 0,
    posts: 0,
    completed: 0,
    comments: 0,
    startedAt: null,
    finishedAt: null,
    message: null,
  }
}
