/** 模块清单：外壳只认这份声明（ADR 0003）。 */
import { Rss, Users } from '@lucide/vue'
import type { ModuleManifest } from '@renderer/shell/types'
import CommunityInspector from './components/CommunityInspector.vue'
import CommunitySidebar from './components/CommunitySidebar.vue'
import CommunityView from './views/CommunityView.vue'
import OverviewCommunityCard from './components/OverviewCommunityCard.vue'
import CommunitySettingsSection from './views/CommunitySettingsSection.vue'
import { formatCount, postRange } from './format'
import { focusSearch, postList, pullRun, stats } from './state'

export const communityManifest: ModuleManifest = {
  id: 'community',
  title: '里海的朋友们',
  icon: Users,
  sidebar: CommunitySidebar,
  inspector: CommunityInspector,
  inspectorTitle: () => '评论与点赞',
  hasInspector: () => postList.selectedId.value !== null,
  status: () =>
    pullRun.pulling.value
      ? [{ text: pullRun.text.value, tone: 'accent' }]
      : [
          {
            text:
              formatCount(stats.value.posts) +
              ' 条动态 · ' +
              formatCount(stats.value.comments) +
              ' 条评论',
          },
          {
            text: postRange(stats.value.firstPostAt, stats.value.lastPostAt) ?? '还没有动态',
            tone: 'muted',
          },
        ],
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
