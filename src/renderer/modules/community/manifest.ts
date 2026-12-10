/** 模块清单：外壳只认这份声明（ADR 0003）。 */
import { Rss, Users } from '@lucide/vue'
import type { ModuleManifest } from '@renderer/shell/types'
import CommunityView from './views/CommunityView.vue'
import OverviewCommunityCard from './components/OverviewCommunityCard.vue'
import CommunitySettingsSection from './views/CommunitySettingsSection.vue'
import { focusSearch, pullRun } from './state'

export const communityManifest: ModuleManifest = {
  id: 'community',
  title: '里海的朋友们',
  icon: Users,
  shortcuts: () => [
    { key: 'F5', label: '快捷拉取', run: pullRun.quick },
    { key: '/', label: '聚焦搜索', run: focusSearch },
  ],
  // 登录信息跟着模块走：模块被禁用后这个设置分区也不再出现
  settingsSections: [
    { id: 'community', label: '里海的朋友们', icon: Rss, component: CommunitySettingsSection },
  ],
  overviewCards: [{ id: 'community', label: '里海的朋友们', component: OverviewCommunityCard }],
  routes: [{ path: '/community', name: 'community', component: CommunityView }],
}
