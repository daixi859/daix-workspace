/** 模块清单：外壳只认这份声明（ADR 0003）。 */
import { Server, ServerCog } from '@lucide/vue'
import type { ModuleManifest } from '@workbench/shell/shell/types'
import OverviewServicesCard from './components/OverviewServicesCard.vue'
import ServicesSettingsSection from './views/ServicesSettingsSection.vue'
import ServicesView from './views/ServicesView.vue'

export const servicesManifest: ModuleManifest = {
  id: 'services',
  title: '服务管理',
  icon: Server,
  // 概览卡随模块启用出现在概览页；label 供概览设置指代这张卡
  overviewCards: [{ id: 'services', label: '服务管理', component: OverviewServicesCard }],
  // 集成配置跟着模块走：模块被禁用后这个设置分区也不再出现
  settingsSections: [
    { id: 'services', label: '服务管理', icon: ServerCog, component: ServicesSettingsSection },
  ],
  routes: [{ path: '/services', name: 'services', component: ServicesView }],
}
