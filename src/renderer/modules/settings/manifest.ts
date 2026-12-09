import { Settings } from '@lucide/vue'
import type { ModuleManifest } from '@renderer/shell/types'
import SettingsSidebar from './components/SettingsSidebar.vue'
import SettingsView from './views/SettingsView.vue'

export const settingsManifest: ModuleManifest = {
  id: 'settings',
  title: '设置',
  icon: Settings,
  locked: true,
  sidebar: SettingsSidebar,
  routes: [{ path: '/settings/:section?', name: 'settings', component: SettingsView }],
}
