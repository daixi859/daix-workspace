import { LayoutDashboard } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import { docsUpdatedSince } from '@renderer/data/selectors'
import { startOfWeek, today } from '@renderer/lib/date'
import type { ModuleManifest } from '@renderer/shell/types'
import OverviewView from './views/OverviewView.vue'

export const overviewManifest: ModuleManifest = {
  id: 'overview',
  title: '概览',
  icon: LayoutDashboard,
  locked: true,
  status: () => [
    {
      text:
        entities.documents.value.filter((doc) => doc.kind === 'doc').length + ' 篇文档',
    },
    {
      text: '本周更新 ' + docsUpdatedSince(startOfWeek(today())).length,
      tone: 'muted',
    },
  ],
  routes: [{ path: '/overview', name: 'overview', component: OverviewView }],
}
