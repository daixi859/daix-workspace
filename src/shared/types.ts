/** 领域对象：与主进程、预加载、渲染进程共享的纯类型。 */

export type ModuleId = 'overview' | 'tasks' | 'docs' | 'projects' | 'settings'

export type TaskStatus = 'todo' | 'doing' | 'done'
export type ProjectStatus = 'planning' | 'active' | 'paused' | 'done'
export type Priority = 'urgent' | 'high' | 'medium' | 'low'
export type TagColor = 'slate' | 'red' | 'amber' | 'green' | 'teal' | 'blue' | 'violet'

/** 成员：本机维护的人员名单里的一位，没有账号。 */
export interface Member {
  id: string
  name: string
  role: string
  /** 头像色编号，对应设计变量 --avatar-1 … --avatar-6 */
  color: number
  isMe: boolean
}

/** 标签：全工作台共享的分类标记。 */
export interface Tag {
  id: string
  name: string
  color: TagColor
}

/** 任务：一件要做的事，可以属于一个项目，也可以不属于。 */
export interface Task {
  id: string
  /** 供人引用的短编号，如 T-104 */
  key: string
  title: string
  description: string
  status: TaskStatus
  priority: Priority
  assigneeId: string | null
  projectId: string | null
  tagIds: string[]
  /** 到期日，YYYY-MM-DD */
  dueDate: string | null
  createdAt: string
  updatedAt: string
  /** 变为「已完成」的时刻，用于完成趋势 */
  completedAt: string | null
  /** 同一状态列内的排序权重 */
  order: number
}

/** 项目：有目标、有负责人、有起止时间的事；进度由其下任务自动算出。 */
export interface Project {
  id: string
  key: string
  name: string
  description: string
  status: ProjectStatus
  priority: Priority
  ownerId: string | null
  tagIds: string[]
  startDate: string | null
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

/** 文档：一篇 Markdown 文档，或一个文件夹；按树组织。 */
export interface Doc {
  id: string
  title: string
  parentId: string | null
  kind: 'folder' | 'doc'
  content: string
  authorId: string | null
  tagIds: string[]
  createdAt: string
  updatedAt: string
  order: number
}

export type DueScope = 'overdue' | 'today' | 'week' | 'later' | 'none'

/** 任务视图：保存下来的筛选组合。 */
export interface TaskView {
  id: string
  name: string
  builtIn: boolean
  scope: 'all' | 'mine'
  statuses: TaskStatus[]
  due: DueScope | null
  order: number
}

/** 项目视图：保存下来的筛选组合。 */
export interface ProjectView {
  id: string
  name: string
  builtIn: boolean
  scope: 'all' | 'mine'
  statuses: ProjectStatus[]
  order: number
}

export interface Snapshot {
  tasks: Task[]
  projects: Project[]
  documents: Doc[]
  members: Member[]
  tags: Tag[]
  taskViews: TaskView[]
  projectViews: ProjectView[]
}
