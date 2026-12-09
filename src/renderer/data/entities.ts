/** 实体缓存：渲染进程里按类型存放全部实体的镜像。派生值都从它算。 */
import { computed, shallowRef, type ShallowRef } from 'vue'
import type { DocPatch, NewDoc, NewTag } from '@shared/api'
import type { Doc, Snapshot, Tag } from '@shared/types'
import { collectSubtree } from '@shared/tree'
import { service } from './service'

const documents = shallowRef<Doc[]>([])
const tags = shallowRef<Tag[]>([])
const ready = shallowRef(false)
const loadError = shallowRef<string | null>(null)

function apply(snapshot: Snapshot): void {
  documents.value = snapshot.documents
  tags.value = snapshot.tags
}

export async function hydrate(): Promise<void> {
  try {
    apply(await service.app.snapshot())
    loadError.value = null
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : String(error)
  } finally {
    ready.value = true
  }
}

function replace<T extends { id: string }>(list: ShallowRef<T[]>, item: T): T {
  const index = list.value.findIndex((candidate) => candidate.id === item.id)
  const next = list.value.slice()
  if (index === -1) next.push(item)
  else next[index] = item
  list.value = next
  return item
}

function drop<T extends { id: string }>(list: ShallowRef<T[]>, id: string): void {
  list.value = list.value.filter((item) => item.id !== id)
}

export const entities = {
  documents,
  tags,
  ready,
  loadError,
}

export const tagById = computed(() => new Map(tags.value.map((t) => [t.id, t])))
export const docById = computed(() => new Map(documents.value.map((d) => [d.id, d])))

/** 写操作：先落到数据服务，再用返回结果更新缓存。 */
export const actions = {
  async resetData(): Promise<void> {
    apply(await service.app.reset())
  },

  documents: {
    async create(input: NewDoc): Promise<Doc> {
      return replace(documents, await service.documents.create(input))
    },
    async update(id: string, patch: DocPatch): Promise<Doc> {
      return replace(documents, await service.documents.update(id, patch))
    },
    /** 删除一棵子树（含自身），返回被删的全部 id，供调用方清理派生状态。 */
    async remove(id: string): Promise<string[]> {
      const removed = collectSubtree(documents.value, id)
      const gone = new Set(removed)
      await service.documents.remove(id)
      documents.value = documents.value.filter((doc) => !gone.has(doc.id))
      return removed
    },
  },

  tags: {
    async create(input: NewTag): Promise<Tag> {
      return replace(tags, await service.tags.create(input))
    },
    async update(id: string, patch: Partial<Tag>): Promise<Tag> {
      return replace(tags, await service.tags.update(id, patch))
    },
    async remove(id: string): Promise<void> {
      await service.tags.remove(id)
      drop(tags, id)
      documents.value = documents.value.map((doc) => ({
        ...doc,
        tagIds: doc.tagIds.filter((tagId) => tagId !== id),
      }))
    },
  },
}
