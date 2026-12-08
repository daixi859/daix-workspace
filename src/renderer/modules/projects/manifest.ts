import { Table2 } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import { currentPath, navigate } from '@renderer/shell/navigate'
import type { ModuleManifest } from '@renderer/shell/types'
import ProjectInspector from './components/ProjectInspector.vue'
import ProjectsSidebar from './components/ProjectsSidebar.vue'
import ProjectsView from './views/ProjectsView.vue'
import {
  activeViewId,
  createOpen,
  groupBy,
  selectedId,
  selectedProject,
  visibleColumns,
} from './state'

export const projectsManifest: ModuleManifest = {
  id: 'projects',
  title: '项目',
  icon: Table2,
  sidebar: ProjectsSidebar,
  inspector: ProjectInspector,
  inspectorTitle: () => '项目详情',
  hasInspector: () => selectedProject.value !== null,
  status: () => [
    { text: entities.projects.value.length + ' 个项目' },
    {
      text:
        '进行中 ' + entities.projects.value.filter((project) => project.status === 'active').length,
      tone: 'accent',
    },
    {
      text:
        '规划中 ' +
        entities.projects.value.filter((project) => project.status === 'planning').length,
      tone: 'muted',
    },
  ],
  commands: () => [
    {
      id: 'projects:new',
      title: '新建项目',
      keywords: 'new project 新建 项目',
      shortcut: 'Mod+N',
      run: () => {
        createOpen.value = true
        if (currentPath() !== '/projects') navigate('/projects')
      },
    },
    {
      id: 'projects:group-status',
      title: '项目：按状态分组',
      keywords: 'group 分组 状态',
      run: () => (groupBy.value = 'status'),
    },
    {
      id: 'projects:columns',
      title: '项目：显示起止日期与更新时间',
      keywords: 'columns 列 起止 更新',
      run: () => {
        visibleColumns.value = { ...visibleColumns.value, dates: true, updated: true }
      },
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
    if (kind !== 'project') return
    if (!entities.projects.value.some((project) => project.id === id)) return
    activeViewId.value = 'pv-all'
    selectedId.value = id
    navigate('/projects')
  },
  routes: [{ path: '/projects', name: 'projects', component: ProjectsView }],
}
