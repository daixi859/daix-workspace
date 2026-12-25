/** 文档模块的状态：当前文档、编辑视图、搜索、文件夹展开。模块级单例。 */
import { computed, ref } from 'vue'
import type { Doc } from '@workbench/contracts/types'
import { entities } from '@workbench/shell/data/entities'
import { navigate } from '@workbench/shell/shell/navigate'
import type { StatusItem } from '@workbench/shell/shell/types'

export type DocMode = 'edit' | 'split' | 'preview'

export const selectedDocId = ref<string | null>(null)
export const mode = ref<DocMode>('split')
export const search = ref('')
export const expanded = ref<Record<string, boolean>>({})
export const saving = ref(false)

export const documents = computed(() => entities.documents.value)

export const selectedDoc = computed<Doc | null>(() =>
  selectedDocId.value
    ? (entities.documents.value.find((doc) => doc.id === selectedDocId.value) ?? null)
    : null,
)

export function selectDoc(id: string | null): void {
  selectedDocId.value = id
}

/** 从别的模块打开一篇文档：展开所在文件夹并选中，跳到文档页。 */
export function revealDoc(id: string): void {
  if (!entities.documents.value.some((doc) => doc.id === id)) return
  ensureExpanded(id)
  selectedDocId.value = id
  navigate('/docs')
}

export interface TreeRow {
  doc: Doc
  depth: number
  hasChildren: boolean
  expanded: boolean
}

export function flattenTree(
  docs: Doc[],
  expandedState: Record<string, boolean>,
  parentId: string | null = null,
  depth = 0,
): TreeRow[] {
  const children = docs
    .filter((doc) => doc.parentId === parentId)
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1
      return a.order - b.order
    })

  const rows: TreeRow[] = []
  for (const doc of children) {
    const hasChildren = docs.some((candidate) => candidate.parentId === doc.id)
    const isExpanded = Boolean(expandedState[doc.id])
    rows.push({ doc, depth, hasChildren, expanded: isExpanded })
    if (doc.kind === 'folder' && isExpanded) {
      rows.push(...flattenTree(docs, expandedState, doc.id, depth + 1))
    }
  }
  return rows
}

export const treeRows = computed(() => flattenTree(entities.documents.value, expanded.value))

export const searchResults = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return []
  return entities.documents.value.filter(
    (doc) => doc.kind === 'doc' && doc.title.toLowerCase().includes(q),
  )
})

export function toggleFolder(id: string): void {
  expanded.value = { ...expanded.value, [id]: !expanded.value[id] }
}

export function ensureExpanded(id: string | null): void {
  let current = id ? entities.documents.value.find((doc) => doc.id === id) : null
  const next = { ...expanded.value }
  while (current?.parentId) {
    next[current.parentId] = true
    current = entities.documents.value.find((doc) => doc.id === current?.parentId) ?? null
  }
  expanded.value = next
}

export const docCount = computed(
  () => entities.documents.value.filter((doc) => doc.kind === 'doc').length,
)
export const folderCount = computed(
  () => entities.documents.value.filter((doc) => doc.kind === 'folder').length,
)

/** 模块状态栏条目：文档页底部显示文档与文件夹数量。 */
export const status = computed<StatusItem[]>(() => [
  { text: docCount.value + ' 篇文档' },
  { text: folderCount.value + ' 个文件夹', tone: 'muted' },
])
