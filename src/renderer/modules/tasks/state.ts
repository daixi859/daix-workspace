/** 任务模块的状态：视图、筛选、布局、选中与批量选择。模块级单例。 */
import { computed, ref } from 'vue'
import type { Priority, Task, TaskStatus, TaskView } from '@shared/types'
import { dueScope, today } from '@renderer/lib/date'
import { actions, entities, me } from '@renderer/data/entities'

export type TaskLayout = 'list' | 'board'
export type TaskGroup = 'status' | 'project' | 'priority' | 'due'
export type TaskSort = 'due' | 'priority' | 'updated' | 'title'

export const STATUS_ORDER: TaskStatus[] = ['todo', 'doing', 'done']
export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: '待办',
  doing: '进行中',
  done: '已完成',
}
export const PRIORITY_ORDER: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
}
export const PRIORITY_LABEL: Record<Priority, string> = {
  urgent: '紧急',
  high: '高',
  medium: '中',
  low: '低',
}

export const STATUS_OPTIONS = STATUS_ORDER.map((status) => ({
  value: status,
  label: STATUS_LABEL[status],
}))

export const SORT_OPTIONS = [
  { value: 'due', label: '按截止日期' },
  { value: 'priority', label: '按优先级' },
  { value: 'updated', label: '按更新时间' },
  { value: 'title', label: '按标题' },
] as const
export const PRIORITY_OPTIONS = (Object.keys(PRIORITY_LABEL) as Priority[]).map((priority) => ({
  value: priority,
  label: PRIORITY_LABEL[priority],
}))

const collator = new Intl.Collator('zh-Hans', { numeric: true, sensitivity: 'base' })

export const activeViewId = ref('tv-all')
export const layout = ref<TaskLayout>('list')
export const groupBy = ref<TaskGroup>('status')
export const sortBy = ref<TaskSort>('due')
export const search = ref('')
export const projectFilter = ref<string | null>(null)
export const tagFilter = ref<string | null>(null)
export const selectedId = ref<string | null>(null)
export const checkedIds = ref<string[]>([])
export const createOpen = ref(false)
export const createStatus = ref<TaskStatus>('todo')
export const draggingId = ref<string | null>(null)
export const dropStatus = ref<TaskStatus | null>(null)

export const activeView = computed<TaskView | null>(
  () => entities.taskViews.value.find((view) => view.id === activeViewId.value) ?? null,
)

export function matchesView(task: Task, view: TaskView): boolean {
  if (view.scope === 'mine' && task.assigneeId !== me.value?.id) return false
  if (view.statuses.length > 0 && !view.statuses.includes(task.status)) return false
  if (view.due && dueScope(task.dueDate) !== view.due) return false
  return true
}

export function matchesCurrentFilters(task: Task): boolean {
  const view = activeView.value
  if (view && !matchesView(task, view)) return false
  if (projectFilter.value && task.projectId !== projectFilter.value) return false
  if (tagFilter.value && !task.tagIds.includes(tagFilter.value)) return false
  const q = search.value.trim().toLowerCase()
  if (q && !(task.title + ' ' + task.key + ' ' + task.description).toLowerCase().includes(q)) {
    return false
  }
  return true
}

export const visibleTasks = computed(() => {
  const list = entities.tasks.value.filter(matchesCurrentFilters)
  const byDue = (a: Task, b: Task): number =>
    (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31')
  return [...list].sort((a, b) => {
    if (sortBy.value === 'priority') {
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || byDue(a, b)
    }
    if (sortBy.value === 'updated') return b.updatedAt.localeCompare(a.updatedAt)
    if (sortBy.value === 'title') return collator.compare(a.title, b.title)
    return byDue(a, b) || a.order - b.order
  })
})

export interface TaskGroupData {
  key: string
  label: string
  hint?: string
  tasks: Task[]
}

export const groups = computed<TaskGroupData[]>(() => {
  if (groupBy.value === 'status' || layout.value === 'board') {
    return STATUS_ORDER.map((status) => ({
      key: status,
      label: STATUS_LABEL[status],
      tasks: visibleTasks.value.filter((task) => task.status === status),
    }))
  }

  if (groupBy.value === 'priority') {
    return (Object.keys(PRIORITY_LABEL) as Priority[]).map((priority) => ({
      key: priority,
      label: PRIORITY_LABEL[priority] + '优先级',
      tasks: visibleTasks.value.filter((task) => task.priority === priority),
    }))
  }

  if (groupBy.value === 'project') {
    const list: TaskGroupData[] = entities.projects.value.map((project) => ({
      key: project.id,
      label: project.name,
      hint: project.key,
      tasks: visibleTasks.value.filter((task) => task.projectId === project.id),
    }))
    const loose = visibleTasks.value.filter((task) => task.projectId === null)
    if (loose.length) list.push({ key: 'none', label: '未归属项目', tasks: loose })
    return list.filter((group) => group.tasks.length > 0)
  }

  const buckets: { key: string; label: string }[] = [
    { key: 'overdue', label: '已逾期' },
    { key: 'today', label: '今天' },
    { key: 'week', label: '本周内' },
    { key: 'later', label: '以后' },
    { key: 'none', label: '未排期' },
  ]
  return buckets
    .map((bucket) => ({
      ...bucket,
      tasks: visibleTasks.value.filter((task) => dueScope(task.dueDate) === bucket.key),
    }))
    .filter((group) => group.tasks.length > 0)
})

export function countForView(view: TaskView): number {
  return entities.tasks.value.filter((task) => matchesView(task, view)).length
}

export function countForProject(projectId: string): number {
  return entities.tasks.value.filter(
    (task) => task.projectId === projectId && task.status !== 'done',
  ).length
}

export function countForTag(tagId: string): number {
  return entities.tasks.value.filter(
    (task) => task.tagIds.includes(tagId) && task.status !== 'done',
  ).length
}

export const selectedTask = computed<Task | null>(() =>
  selectedId.value
    ? (entities.tasks.value.find((task) => task.id === selectedId.value) ?? null)
    : null,
)

export const allChecked = computed(
  () => visibleTasks.value.length > 0 && checkedIds.value.length === visibleTasks.value.length,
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
  checkedIds.value = allChecked.value ? [] : visibleTasks.value.map((task) => task.id)
}

export function clearChecked(): void {
  checkedIds.value = []
}

export async function updateTask(
  id: string,
  patch: Parameters<typeof actions.tasks.update>[1],
): Promise<void> {
  await actions.tasks.update(id, patch)
}

export async function moveTask(task: Task, status: TaskStatus): Promise<void> {
  if (task.status === status) return
  const siblings = entities.tasks.value.filter((candidate) => candidate.status === status)
  const order = siblings.reduce((max, candidate) => Math.max(max, candidate.order), -1) + 1
  await updateTask(task.id, { status, order })
}

export async function removeTask(id: string): Promise<void> {
  await actions.tasks.remove(id)
  if (selectedId.value === id) selectedId.value = null
  checkedIds.value = checkedIds.value.filter((candidate) => candidate !== id)
}

export async function bulkUpdate(patch: Parameters<typeof actions.tasks.update>[1]): Promise<void> {
  const ids = [...checkedIds.value]
  for (const id of ids) await actions.tasks.update(id, patch)
  clearChecked()
}

export async function bulkRemove(): Promise<void> {
  const ids = [...checkedIds.value]
  for (const id of ids) await actions.tasks.remove(id)
  clearChecked()
  if (selectedId.value && !entities.tasks.value.some((task) => task.id === selectedId.value)) {
    selectedId.value = null
  }
}

/** 当前筛选条件下今天到期的数量，用于工具栏提示。 */
export const dueTodayCount = computed(
  () => visibleTasks.value.filter((task) => task.dueDate === today()).length,
)
