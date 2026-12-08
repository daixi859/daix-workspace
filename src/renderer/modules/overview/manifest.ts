import { LayoutDashboard } from '@lucide/vue'
import { navigate } from '@renderer/shell/navigate'
import { entities } from '@renderer/data/entities'
import { dueThisWeek, overdueTasks } from '@renderer/data/selectors'
import type { ModuleManifest } from '@renderer/shell/types'
import OverviewSidebar from './components/OverviewSidebar.vue'
import OverviewView from './views/OverviewView.vue'

export const overviewManifest: ModuleManifest = {
  id: 'overview',
  title: '概览',
  icon: LayoutDashboard,
  locked: true,
  sidebar: OverviewSidebar,
  status: () => {
    const open = entities.tasks.value.filter((task) => task.status !== 'done').length
    const overdue = overdueTasks.value.length
    const week = dueThisWeek.value.length
    return [
      { text: '任务 ' + entities.tasks.value.length },
      { text: '进行中 ' + open },
      { text: '本周到期 ' + week, tone: week > 0 ? 'accent' : 'muted' },
      { text: '逾期 ' + overdue, tone: overdue > 0 ? 'danger' : 'muted' },
    ]
  },
  commands: () => [
    {
      id: 'overview:open',
      title: '打开概览',
      keywords: 'overview 首页 仪表盘',
      run: () => navigate('/overview'),
    },
  ],
  routes: [{ path: '/overview', name: 'overview', component: OverviewView }],
}
