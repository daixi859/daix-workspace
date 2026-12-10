import type { Component } from 'vue'
import type { RouteRecordRaw } from 'vue-router'
import type { ModuleId } from '@shared/types'

export interface StatusItem {
  text: string
  tone?: 'default' | 'muted' | 'accent' | 'warning' | 'danger'
}

type EntityKind = 'doc'

/** 模块声明的设置分区：只有模块启用时才出现在设置页。 */
export interface ModuleSettingSection {
  id: string
  label: string
  icon: Component
  component: Component
}

/** 模块声明的概览卡片：只有模块启用时才出现在概览页栅格里。 */
export interface ModuleOverviewCard {
  id: string
  /** 卡片显示名，概览设置里用它在列表中指代这张卡 */
  label: string
  component: Component
  /** 栅格列跨度（概览栅格共 3 列），默认 1 */
  span?: 1 | 2 | 3
}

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
  /** 模块自己的快捷键；label 供设置页的快捷键清单展示 */
  shortcuts?: () => { key: string; label: string; run: () => void }[]
  /** 模块自己的设置分区；模块被禁用后分区随之消失，配置仍留在本机 */
  settingsSections?: ModuleSettingSection[]
  /** 模块的概览卡片；模块被禁用后卡片随之消失 */
  overviewCards?: ModuleOverviewCard[]
  /** 从别的模块打开某个实体 */
  reveal?: (kind: EntityKind, id: string) => void
  routes: RouteRecordRaw[]
}
