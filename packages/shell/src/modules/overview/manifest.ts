import { LayoutDashboard } from '@lucide/vue'
import type { ModuleManifest } from '@workbench/shell/shell/types'
import OverviewView from './views/OverviewView.vue'

// 概览不上状态栏：它是首页摘要，数字都在自己的卡片里；
// 状态栏留给各业务模块的实时状态。
export const overviewManifest: ModuleManifest = {
  id: 'overview',
  title: '概览',
  icon: LayoutDashboard,
  locked: true,
  routes: [{ path: '/overview', name: 'overview', component: OverviewView }],
}