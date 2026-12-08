/** 主进程暴露给渲染进程的能力。预加载脚本按「一条消息一个方法」封装，不暴露 ipcRenderer。 */
import type { Appearance, ModulesState } from './appearance'
import type { Doc, Member, Project, ProjectView, Snapshot, Tag, Task, TaskView } from './types'

export type NewTask = Pick<Task, 'title'> &
  Partial<Omit<Task, 'id' | 'key' | 'createdAt' | 'updatedAt'>>
export type TaskPatch = Partial<Omit<Task, 'id' | 'key' | 'createdAt'>>
export type NewProject = Pick<Project, 'name'> &
  Partial<Omit<Project, 'id' | 'key' | 'createdAt' | 'updatedAt'>>
export type ProjectPatch = Partial<Omit<Project, 'id' | 'key' | 'createdAt'>>
export type NewDoc = Pick<Doc, 'title' | 'kind'> &
  Partial<Omit<Doc, 'id' | 'createdAt' | 'updatedAt'>>
export type DocPatch = Partial<Omit<Doc, 'id' | 'createdAt'>>
export type MemberPatch = Partial<Omit<Member, 'id'>>
export type NewTag = Pick<Tag, 'name' | 'color'>
export type NewTaskView = Pick<TaskView, 'name' | 'scope' | 'statuses' | 'due'>
export type NewProjectView = Pick<ProjectView, 'name' | 'scope' | 'statuses'>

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
  tasks: {
    create(input: NewTask): Promise<Task>
    update(id: string, patch: TaskPatch): Promise<Task>
    remove(id: string): Promise<void>
  }
  projects: {
    create(input: NewProject): Promise<Project>
    update(id: string, patch: ProjectPatch): Promise<Project>
    remove(id: string): Promise<void>
  }
  documents: {
    create(input: NewDoc): Promise<Doc>
    update(id: string, patch: DocPatch): Promise<Doc>
    remove(id: string): Promise<void>
  }
  members: {
    create(input: Pick<Member, 'name'> & Partial<Omit<Member, 'id'>>): Promise<Member>
    update(id: string, patch: MemberPatch): Promise<Member>
    remove(id: string): Promise<void>
  }
  tags: {
    create(input: NewTag): Promise<Tag>
    update(id: string, patch: Partial<Tag>): Promise<Tag>
    remove(id: string): Promise<void>
  }
  taskViews: {
    create(input: NewTaskView): Promise<TaskView>
    remove(id: string): Promise<void>
  }
  projectViews: {
    create(input: NewProjectView): Promise<ProjectView>
    remove(id: string): Promise<void>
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
  tasksCreate: 'tasks:create',
  tasksUpdate: 'tasks:update',
  tasksRemove: 'tasks:remove',
  projectsCreate: 'projects:create',
  projectsUpdate: 'projects:update',
  projectsRemove: 'projects:remove',
  docsCreate: 'documents:create',
  docsUpdate: 'documents:update',
  docsRemove: 'documents:remove',
  membersCreate: 'members:create',
  membersUpdate: 'members:update',
  membersRemove: 'members:remove',
  tagsCreate: 'tags:create',
  tagsUpdate: 'tags:update',
  tagsRemove: 'tags:remove',
  taskViewsCreate: 'task-views:create',
  taskViewsRemove: 'task-views:remove',
  projectViewsCreate: 'project-views:create',
  projectViewsRemove: 'project-views:remove',
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximized: 'window:maximized',
  openExternal: 'app:open-external',
} as const
