import { Settings } from '@lucide/vue'
import type { ModuleManifest } from '@workbench/shell/shell/types'
import SettingsView from './views/SettingsView.vue'

export const settingsManifest: ModuleManifest = {
  id: 'settings',
  title: '设置',
  icon: Settings,
  locked: true,
  routes: [{ path: '/settings/:section?', name: 'settings', component: SettingsView }],
}
