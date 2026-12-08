import { ListTodo } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import { dueThisWeek, overdueTasks } from '@renderer/data/selectors'
import { currentPath, navigate } from '@renderer/shell/navigate'
import type { ModuleManifest } from '@renderer/shell/types'
import TaskInspector from './components/TaskInspector.vue'
import TasksSidebar from './components/TasksSidebar.vue'
import TasksView from './views/TasksView.vue'
import { activeViewId, createOpen, layout, selectedId, selectedTask, visibleTasks } from './state'

export const tasksManifest: ModuleManifest = {
  id: 'tasks',
  title: '任务',
  icon: ListTodo,
  sidebar: TasksSidebar,
  inspector: TaskInspector,
  inspectorTitle: () => '任务详情',
  hasInspector: () => selectedTask.value !== null,
  status: () => {
    const list = visibleTasks.value
    const doing = list.filter((task) => task.status === 'doing').length
    const overdue = overdueTasks.value.length
    const week = dueThisWeek.value.length
    return [
      { text: list.length + ' 条' },
      { text: '进行中 ' + doing, tone: doing > 0 ? 'accent' : 'muted' },
      { text: '本周到期 ' + week, tone: week > 0 ? 'muted' : 'muted' },
      { text: '逾期 ' + overdue, tone: overdue > 0 ? 'danger' : 'muted' },
    ]
  },
  commands: () => [
    {
      id: 'tasks:new',
      title: '新建任务',
      keywords: 'new task 新建 任务',
      shortcut: 'Mod+N',
      run: () => {
        createOpen.value = true
        if (currentPath() !== '/tasks') navigate('/tasks')
      },
    },
    {
      id: 'tasks:layout-list',
      title: '任务：切换到列表',
      keywords: 'list 列表',
      run: () => (layout.value = 'list'),
    },
    {
      id: 'tasks:layout-board',
      title: '任务：切换到看板',
      keywords: 'board 看板',
      run: () => (layout.value = 'board'),
    },
    {
      id: 'tasks:view-mine',
      title: '任务：显示我负责的',
      keywords: 'mine 我负责的',
      run: () => (activeViewId.value = 'tv-mine'),
    },
    {
      id: 'tasks:view-overdue',
      title: '任务：显示已逾期',
      keywords: 'overdue 逾期',
      run: () => (activeViewId.value = 'tv-overdue'),
    },
  ],
  shortcuts: () => [
    {
      key: 'Mod+N',
      run: () => {
        createOpen.value = true
      },
    },
  ],
  reveal: (kind, id) => {
    if (kind !== 'task') return
    if (!entities.tasks.value.some((task) => task.id === id)) return
    activeViewId.value = 'tv-all'
    selectedId.value = id
    navigate('/tasks')
  },
  routes: [{ path: '/tasks', name: 'tasks', component: TasksView }],
}
