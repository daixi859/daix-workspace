import { Settings } from '@lucide/vue'
import { navigate } from '@renderer/shell/navigate'
import type { ModuleManifest } from '@renderer/shell/types'
import SettingsSidebar from './components/SettingsSidebar.vue'
import SettingsView from './views/SettingsView.vue'

export const settingsManifest: ModuleManifest = {
  id: 'settings',
  title: '设置',
  icon: Settings,
  locked: true,
  sidebar: SettingsSidebar,
  commands: () => [
    {
      id: 'settings:appearance',
      title: '设置：外观',
      keywords: 'appearance 外观 主题 强调色 密度 字号',
      run: () => navigate('/settings/appearance'),
    },
    {
      id: 'settings:modules',
      title: '设置：模块',
      keywords: 'modules 模块 启用 禁用 排序',
      run: () => navigate('/settings/modules'),
    },
    {
      id: 'settings:members',
      title: '设置：成员',
      keywords: 'members 成员 人员',
      run: () => navigate('/settings/members'),
    },
    {
      id: 'settings:tags',
      title: '设置：标签',
      keywords: 'tags 标签',
      run: () => navigate('/settings/tags'),
    },
    {
      id: 'settings:shortcuts',
      title: '设置：快捷键',
      keywords: 'shortcuts 快捷键',
      run: () => navigate('/settings/shortcuts'),
    },
    {
      id: 'settings:about',
      title: '设置：关于',
      keywords: 'about 关于 版本',
      run: () => navigate('/settings/about'),
    },
  ],
  routes: [{ path: '/settings/:section?', name: 'settings', component: SettingsView }],
}
