/** 派生值：全部从实体缓存算出，不单独存一份。 */
import type { Doc } from '@workbench/contracts/types'
import { parseDay, toIsoDay, today } from '@workbench/contracts/date'
import { docById, entities } from '@workbench/shell/data/entities'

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

/** 每天更新的文档数，与 days 一一对应。 */
export function docsUpdatedPerDay(days: string[]): number[] {
  const counts = new Map(days.map((day) => [day, 0]))
  for (const doc of entities.documents.value) {
    if (doc.kind !== 'doc') continue
    const day = doc.updatedAt.slice(0, 10)
    const current = counts.get(day)
    if (current !== undefined) counts.set(day, current + 1)
  }
  return days.map((day) => counts.get(day) ?? 0)
}

/** 某天（含）之后更新过的文档，新的在前。 */
export function docsUpdatedSince(day: string): Doc[] {
  return entities.documents.value
    .filter((doc) => doc.kind === 'doc' && doc.updatedAt.slice(0, 10) >= day)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** 面包屑：从根到该文档的路径。 */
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
