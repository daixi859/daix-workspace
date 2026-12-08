import { ref } from 'vue'

export type OverviewViewId = 'all' | 'mine' | 'projects'

export const overviewView = ref<OverviewViewId>('all')

export const OVERVIEW_VIEWS = [
  { id: 'all', label: '总览' },
  { id: 'mine', label: '我的任务' },
  { id: 'projects', label: '项目进度' },
] as const
