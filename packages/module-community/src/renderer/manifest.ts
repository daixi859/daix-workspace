/** 模块清单：外壳只认这份声明（ADR 0003）。 */
import { Rss, Users } from '@lucide/vue'
import type { ModuleManifest } from '@workbench/shell/shell/types'
import CommunityView from './views/CommunityView.vue'
import OverviewCommunityCard from './components/OverviewCommunityCard.vue'
import CommunitySettingsSection from './views/CommunitySettingsSection.vue'

export const communityManifest: ModuleManifest = {
  id: 'community',
  title: '里海的朋友们',
  icon: Users,
  // 登录信息跟着模块走：模块被禁用后这个设置分区也不再出现
  settingsSections: [
    { id: 'community', label: '里海的朋友们', icon: Rss, component: CommunitySettingsSection },
  ],
  overviewCards: [{ id: 'community', label: '里海的朋友们', component: OverviewCommunityCard }],
  routes: [{ path: '/community', name: 'community', component: CommunityView }],
}
