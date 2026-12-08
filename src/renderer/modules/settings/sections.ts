import type { Component } from 'vue'
import { Blocks, Info, Keyboard, Palette, Tag, User } from '@lucide/vue'

export interface SettingsSection {
  id: string
  label: string
  icon: Component
}

export const SETTINGS_SECTIONS: SettingsSection[] = [
  { id: 'appearance', label: '外观', icon: Palette },
  { id: 'modules', label: '模块', icon: Blocks },
  { id: 'members', label: '成员', icon: User },
  { id: 'tags', label: '标签', icon: Tag },
  { id: 'shortcuts', label: '快捷键', icon: Keyboard },
  { id: 'about', label: '关于', icon: Info },
]
