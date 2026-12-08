import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import type { ModuleId } from '@shared/types'

export interface CommandDescriptor {
  id: string
  title: string
  /** 搜索用的额外关键词 */
  keywords?: string
  shortcut?: string
  run: () => void
}

export interface StatusItem {
  text: string
  tone?: 'default' | 'muted' | 'accent' | 'warning' | 'danger'
}

export type EntityKind = 'task' | 'doc' | 'project'

/** 模块清单：模块对外声明的全部内容。外壳只认这份清单，不认识模块内部。 */
export interface ModuleManifest {
  id: ModuleId
  title: string
  icon: Component
  /** 概览与设置不可禁用、不可移动 */
  locked?: boolean
  /** 模块侧边栏 */
  sidebar?: Component
  /** 检查器内容；模块自己决定当前有没有选中项 */
  inspector?: Component
  inspectorTitle?: () => string
  hasInspector?: () => boolean
  /** 状态栏左侧的条目，在渲染期间调用，响应式依赖会被跟踪 */
  status?: () => StatusItem[]
  commands: () => CommandDescriptor[]
  shortcuts?: () => { key: string; run: () => void }[]
  /** 从命令面板或别的模块打开某个实体 */
  reveal?: (kind: EntityKind, id: string) => void
  routes: RouteRecordRaw[]
}
