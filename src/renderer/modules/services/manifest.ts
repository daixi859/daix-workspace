/** 模块清单：外壳只认这份声明（ADR 0003）。 */
import { Server, ServerCog } from '@lucide/vue'
import type { ModuleManifest } from '@renderer/shell/types'
import ModuleSidebar from './components/ModuleSidebar.vue'
import ServicesSettingsSection from './views/ServicesSettingsSection.vue'
import ServicesView from './views/ServicesView.vue'
import { runningCount, selectedCount, services, stats } from './state'

export const servicesManifest: ModuleManifest = {
  id: 'services',
  title: '服务管理',
  icon: Server,
  sidebar: ModuleSidebar,
  status: () => [
    {
      text: runningCount.value + ' 运行 / ' + services.value.length + ' 服务',
      tone: runningCount.value > 0 ? 'accent' : 'default',
    },
    { text: selectedCount.value + ' 已选', tone: 'muted' },
    {
      text: 'CPU ' + Math.round(stats.value.cpu) + '% · 内存 ' + Math.round(stats.value.mem) + '%',
      tone: 'muted',
    },
  ],
  // 集成配置跟着模块走：模块被禁用后这个设置分区也不再出现
  settingsSections: [
    { id: 'services', label: '服务管理', icon: ServerCog, component: ServicesSettingsSection },
  ],
  routes: [{ path: '/services', name: 'services', component: ServicesView }],
}
