import { BookOpen } from '@lucide/vue'
import type { ModuleManifest } from '@workbench/shell/shell/types'
import DocsView from './views/DocsView.vue'
import OverviewRecentCard from './components/OverviewRecentCard.vue'
import OverviewStatCard from './components/OverviewStatCard.vue'
import OverviewTagsCard from './components/OverviewTagsCard.vue'
import OverviewTrendCard from './components/OverviewTrendCard.vue'
import { revealDoc } from './state'

export const docsManifest: ModuleManifest = {
  id: 'docs',
  title: '文档',
  icon: BookOpen,
  reveal: (kind, id) => {
    if (kind === 'doc') revealDoc(id)
  },
  // 概览卡随模块启用出现在概览页；span 按概览页 3 列栅格声明，label 供概览设置指代
  overviewCards: [
    { id: 'stat', label: '文档', component: OverviewStatCard, span: 3 },
    { id: 'trend', label: '文档更新趋势', component: OverviewTrendCard, span: 2 },
    { id: 'tags', label: '标签', component: OverviewTagsCard },
    { id: 'recent', label: '最近更新', component: OverviewRecentCard },
  ],
  routes: [{ path: '/docs', name: 'docs', component: DocsView }],
}
