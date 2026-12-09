import { actions, entities } from '@renderer/data/entities'
import { toast } from '@renderer/shell/state'
import { ensureExpanded, selectDoc, selectedDocId } from './state'

async function createEntry(kind: 'doc' | 'folder', parentId: string | null = null): Promise<void> {
  const isDoc = kind === 'doc'
  const created = await actions.documents.create({
    title: isDoc ? '未命名文档' : '新建文件夹',
    kind,
    parentId,
    tagIds: [],
  })
  if (parentId) ensureExpanded(parentId)
  selectDoc(created.id)
  toast('已新建' + (isDoc ? '文档' : '文件夹'), 'success')
}

export function createDoc(parentId: string | null = null): Promise<void> {
  return createEntry('doc', parentId)
}

export function createFolder(parentId: string | null = null): Promise<void> {
  return createEntry('folder', parentId)
}

export async function renameDoc(id: string, title: string): Promise<void> {
  const next = title.trim()
  if (!next) return
  await actions.documents.update(id, { title: next })
}

export async function removeDoc(id: string): Promise<void> {
  const doc = entities.documents.value.find((candidate) => candidate.id === id)
  const removed = await actions.documents.remove(id)
  // 选中的可能是被删子树里的文档而不只是被删者本身
  const current = selectedDocId.value
  if (current && removed.includes(current)) selectDoc(null)
  toast('已删除' + (doc?.kind === 'folder' ? '文件夹' : '文档'))
}
