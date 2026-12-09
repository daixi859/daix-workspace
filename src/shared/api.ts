/** 主进程暴露给渲染进程的能力。预加载脚本按「一条消息一个方法」封装，不暴露 ipcRenderer。 */
import type { Appearance, LayoutState, ModulesState } from './appearance'
import type { Doc, Snapshot, Tag } from './types'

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
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggle-maximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:is-maximized',
  windowMaximized: 'window:maximized',
  openExternal: 'app:open-external',
} as const
