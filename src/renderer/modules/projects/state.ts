/** 项目模块的状态：视图、表格的排序 / 分组 / 列显示 / 分页、选中与批量选择。 */
import { computed, ref } from 'vue'
import type { Project, ProjectStatus, ProjectView } from '@shared/types'
import { projectProgress } from '@renderer/data/selectors'
import { actions, entities, me } from '@renderer/data/entities'

export type ProjectGroup = 'none' | 'status' | 'owner'
export type ProjectSort = 'name' | 'status' | 'priority' | 'owner' | 'progress' | 'due' | 'updated'
export type ColumnId =
  'name' | 'status' | 'owner' | 'priority' | 'progress' | 'tasks' | 'dates' | 'tags' | 'updated'

export const STATUS_ORDER: ProjectStatus[] = ['planning', 'active', 'paused', 'done']
export const STATUS_LABEL: Record<ProjectStatus, string> = {
  planning: '规划中',
  active: '进行中',
  paused: '已暂停',
  done: '已完成',
}

export const PRIORITY_LABEL: Record<string, string> = {
  urgent: '紧急',
  high: '高',
  medium: '中',
  low: '低',
}

const PRIORITY_ORDER: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 }
const collator = new Intl.Collator('zh-Hans', { numeric: true, sensitivity: 'base' })

export const activeViewId = ref('pv-all')
export const search = ref('')
export const tagFilter = ref<string | null>(null)
export const groupBy = ref<ProjectGroup>('none')
export const sortBy = ref<ProjectSort>('due')
export const sortDir = ref<'asc' | 'desc'>('asc')
export const selectedId = ref<string | null>(null)
export const checkedIds = ref<string[]>([])
export const createOpen = ref(false)
export const page = ref(0)
export const pageSize = ref(10)

export const visibleColumns = ref<Record<ColumnId, boolean>>({
  name: true,
  status: true,
  owner: true,
  priority: true,
  progress: true,
  tasks: true,
  dates: false,
  tags: false,
  updated: false,
})

export const COLUMN_LABELS: Record<ColumnId, string> = {
  name: '项目',
  status: '状态',
  owner: '负责人',
  priority: '优先级',
  progress: '进度',
  tasks: '任务',
  dates: '起止日期',
  tags: '标签',
  updated: '更新',
}

export const activeView = computed<ProjectView | null>(
  () => entities.projectViews.value.find((view) => view.id === activeViewId.value) ?? null,
)

export function matchesView(project: Project, view: ProjectView): boolean {
  if (view.scope === 'mine' && project.ownerId !== me.value?.id) return false
  if (view.statuses.length > 0 && !view.statuses.includes(project.status)) return false
  return true
}

export function matchesCurrentFilters(project: Project): boolean {
  const view = activeView.value
  if (view && !matchesView(project, view)) return false
  if (tagFilter.value && !project.tagIds.includes(tagFilter.value)) return false
  const q = search.value.trim().toLowerCase()
  if (
    q &&
    !(project.name + ' ' + project.key + ' ' + project.description).toLowerCase().includes(q)
  ) {
    return false
  }
  return true
}

export function countForView(view: ProjectView): number {
  return entities.projects.value.filter((project) => matchesView(project, view)).length
}

export function countForTag(tagId: string): number {
  return entities.projects.value.filter((project) => project.tagIds.includes(tagId)).length
}

export const allProjects = computed(() => entities.projects.value.filter(matchesCurrentFilters))

export function compare(a: Project, b: Project): number {
  const dir = sortDir.value === 'asc' ? 1 : -1
  switch (sortBy.value) {
    case 'status':
      return (STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)) * dir
    case 'priority':
      return (PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]) * dir
    case 'owner': {
      const nameA = entities.members.value.find((m) => m.id === a.ownerId)?.name ?? 'zzz'
      const nameB = entities.members.value.find((m) => m.id === b.ownerId)?.name ?? 'zzz'
      return collator.compare(nameA, nameB) * dir
    }
    case 'progress':
      return (projectProgress(a.id).ratio - projectProgress(b.id).ratio) * dir
    case 'due':
      return (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31') * dir
    case 'updated':
      return a.updatedAt.localeCompare(b.updatedAt) * dir
    case 'name':
    default:
      return collator.compare(a.name, b.name) * dir
  }
}

export const sortedProjects = computed(() => [...allProjects.value].sort(compare))

export interface ProjectGroupData {
  key: string
  label: string
  projects: Project[]
}

export const groups = computed<ProjectGroupData[]>(() => {
  if (groupBy.value === 'none') {
    return [{ key: 'all', label: '', projects: sortedProjects.value }]
  }
  if (groupBy.value === 'status') {
    return STATUS_ORDER.map((status) => ({
      key: status,
      label: STATUS_LABEL[status],
      projects: sortedProjects.value.filter((project) => project.status === status),
    })).filter((group) => group.projects.length > 0)
  }
  const owners = entities.members.value.map((member) => ({
    key: member.id,
    label: member.name,
    projects: sortedProjects.value.filter((project) => project.ownerId === member.id),
  }))
  const loose = sortedProjects.value.filter((project) => project.ownerId === null)
  if (loose.length) owners.push({ key: 'none', label: '未分配负责人', projects: loose })
  return owners.filter((group) => group.projects.length > 0)
})

export const totalRows = computed(() => allProjects.value.length)
export const pageCount = computed(() =>
  groupBy.value === 'none' ? Math.max(1, Math.ceil(totalRows.value / pageSize.value)) : 1,
)

export const pagedGroups = computed<ProjectGroupData[]>(() => {
  if (groupBy.value !== 'none') return groups.value
  const start = page.value * pageSize.value
  return [
    {
      key: 'all',
      label: '',
      projects: sortedProjects.value.slice(start, start + pageSize.value),
    },
  ]
})

export const allChecked = computed(
  () => allProjects.value.length > 0 && checkedIds.value.length === allProjects.value.length,
)

export const selectedProject = computed<Project | null>(() =>
  selectedId.value
    ? (entities.projects.value.find((project) => project.id === selectedId.value) ?? null)
    : null,
)

export function select(id: string | null): void {
  selectedId.value = id
}

export function toggleChecked(id: string): void {
  checkedIds.value = checkedIds.value.includes(id)
    ? checkedIds.value.filter((candidate) => candidate !== id)
    : [...checkedIds.value, id]
}

export function toggleCheckAll(): void {
  checkedIds.value = allChecked.value ? [] : allProjects.value.map((project) => project.id)
}

export function clearChecked(): void {
  checkedIds.value = []
}

export function setSort(column: ProjectSort): void {
  if (sortBy.value === column) {
    sortDir.value = sortDir.value === 'asc' ? 'desc' : 'asc'
  } else {
    sortBy.value = column
    sortDir.value = 'asc'
  }
  page.value = 0
}

export function setPage(next: number): void {
  page.value = Math.min(Math.max(0, next), pageCount.value - 1)
}

export async function updateProject(
  id: string,
  patch: Parameters<typeof actions.projects.update>[1],
): Promise<void> {
  await actions.projects.update(id, patch)
}

export async function removeProject(id: string): Promise<void> {
  await actions.projects.remove(id)
  if (selectedId.value === id) selectedId.value = null
  checkedIds.value = checkedIds.value.filter((candidate) => candidate !== id)
}

export async function bulkUpdate(
  patch: Parameters<typeof actions.projects.update>[1],
): Promise<void> {
  const ids = [...checkedIds.value]
  for (const id of ids) await actions.projects.update(id, patch)
  clearChecked()
}

export async function bulkRemove(): Promise<void> {
  const ids = [...checkedIds.value]
  for (const id of ids) await actions.projects.remove(id)
  clearChecked()
  if (selectedId.value && !entities.projects.value.some((p) => p.id === selectedId.value)) {
    selectedId.value = null
  }
}
