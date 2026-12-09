import type { Component } from 'vue'
import { computed } from 'vue'
import { Blocks, Info, Keyboard, Palette, Tag } from '@lucide/vue'
import { moduleSettingSections } from '@renderer/shell/registry'
import { enabledModules } from '@renderer/shell/state'

export interface SettingsSection {
  id: string
  label: string
  icon: Component
  /** 模块注册的分区自带组件；内置分区由设置页直接渲染 */
  component?: Component
}

/** 外壳自带的分区，始终可用。 */
const BUILTIN_SECTIONS: SettingsSection[] = [
  { id: 'appearance', label: '外观', icon: Palette },
  { id: 'modules', label: '模块', icon: Blocks },
  { id: 'tags', label: '标签', icon: Tag },
  { id: 'shortcuts', label: '快捷键', icon: Keyboard },
  { id: 'about', label: '关于', icon: Info },
]

/**
 * 设置页的分区 = 内置分区 + 已启用模块自己注册的分区。
 * 模块被禁用后它的分区一起消失，配置本身仍留在本机；模块分区插在「模块」之后，
 * 紧挨着控制它们的开关。这里在 computed 里才读注册表，避免清单与设置页互相求值。
 */
export const settingsSections = computed<SettingsSection[]>(() => {
  const enabled = new Set(enabledModules.value)
  const fromModules = moduleSettingSections
    .filter((section) => enabled.has(section.moduleId))
    .map((section) => ({
      id: section.id,
      label: section.label,
      icon: section.icon,
      component: section.component,
    }))
  const anchor = BUILTIN_SECTIONS.findIndex((section) => section.id === 'modules')
  return [
    ...BUILTIN_SECTIONS.slice(0, anchor + 1),
    ...fromModules,
    ...BUILTIN_SECTIONS.slice(anchor + 1),
  ]
})
