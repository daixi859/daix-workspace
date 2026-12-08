/** 派生值：全部从实体缓存算出，不单独存一份。 */
import { computed } from 'vue'
import type { Doc, Task } from '@shared/types'
import {
  dueScope,
  endOfWeek,
  parseDay,
  startOfWeek,
  toIsoDay,
  today,
  type DueScopeOf,
} from '@renderer/lib/date'
import { docById, entities, me, projectById } from './entities'

export interface Progress {
  total: number
  done: number
  ratio: number
}

const tasksByProject = computed(() => {
  const map = new Map<string, Task[]>()
  for (const task of entities.tasks.value) {
    if (!task.projectId) continue
    const list = map.get(task.projectId)
    if (list) list.push(task)
    else map.set(task.projectId, [task])
  }
  return map
})

/** 项目进度：该项目下任务的完成比例。 */
export function projectProgress(projectId: string): Progress {
  const list = tasksByProject.value.get(projectId) ?? []
  const done = list.filter((task) => task.status === 'done').length
  return { total: list.length, done, ratio: list.length ? done / list.length : 0 }
}

export function projectTasks(projectId: string): Task[] {
  return tasksByProject.value.get(projectId) ?? []
}

export function isOpen(task: Task): boolean {
  return task.status !== 'done'
}

export function isMine(task: Task): boolean {
  return task.assigneeId !== null && task.assigneeId === me.value?.id
}

export function isOverdue(task: Task, now: string = today()): boolean {
  return isOpen(task) && task.dueDate !== null && task.dueDate < now
}

export function dueScopeOf(task: Task): DueScopeOf {
  return dueScope(task.dueDate)
}

/** 近 n 天的日期序列，从早到晚，含今天。 */
export function recentDays(count: number, now: string = today()): string[] {
  const end = parseDay(now)
  const days: string[] = []
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(end)
    date.setDate(end.getDate() - offset)
    days.push(toIsoDay(date))
  }
  return days
}

/** 每天完成的任务数，与 days 一一对应。传入 assigneeId 时只统计这个人的。 */
export function completedPerDay(days: string[], assigneeId: string | null = null): number[] {
  const counts = new Map(days.map((day) => [day, 0]))
  for (const task of entities.tasks.value) {
    if (!task.completedAt) continue
    if (assigneeId !== null && task.assigneeId !== assigneeId) continue
    const day = task.completedAt.slice(0, 10)
    const current = counts.get(day)
    if (current !== undefined) counts.set(day, current + 1)
  }
  return days.map((day) => counts.get(day) ?? 0)
}

export const overdueTasks = computed(() =>
  entities.tasks.value
    .filter((task) => isOverdue(task))
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
)

export const openTasks = computed(() => entities.tasks.value.filter(isOpen))

export const activeProjects = computed(() =>
  entities.projects.value.filter((project) => project.status === 'active'),
)

export const dueThisWeek = computed(() => {
  const now = today()
  const end = endOfWeek(now)
  return entities.tasks.value.filter(
    (task) => isOpen(task) && task.dueDate !== null && task.dueDate >= now && task.dueDate <= end,
  )
})

export const weekRange = computed(() => ({ start: startOfWeek(today()), end: endOfWeek(today()) }))

export function docsUpdatedSince(day: string): Doc[] {
  return entities.documents.value.filter(
    (doc) => doc.kind === 'doc' && doc.updatedAt.slice(0, 10) >= day,
  )
}

export function projectName(projectId: string | null): string | null {
  return projectId ? (projectById.value.get(projectId)?.name ?? null) : null
}

export function docBreadcrumb(docId: string): Doc[] {
  const trail: Doc[] = []
  const seen = new Set<string>()
  let current = docById.value.get(docId)
  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    trail.unshift(current)
    current = current.parentId ? docById.value.get(current.parentId) : undefined
  }
  return trail
}
