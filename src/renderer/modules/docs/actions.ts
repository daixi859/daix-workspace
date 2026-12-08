import { actions, entities } from '@renderer/data/entities'
import { toast } from '@renderer/shell/state'
import { ensureExpanded, selectDoc, selectedDoc } from './state'

export async function createDoc(parentId: string | null = null): Promise<void> {
  const doc = await actions.documents.create({
    title: '未命名文档',
    kind: 'doc',
    parentId,
    authorId: null,
    tagIds: [],
  })
  if (parentId) ensureExpanded(parentId)
  selectDoc(doc.id)
  toast('已新建文档', 'success')
}

export async function createFolder(parentId: string | null = null): Promise<void> {
  const folder = await actions.documents.create({
    title: '新建文件夹',
    kind: 'folder',
    parentId,
    tagIds: [],
  })
  if (parentId) ensureExpanded(parentId)
  selectDoc(folder.id)
  toast('已新建文件夹', 'success')
}

export async function renameDoc(id: string, title: string): Promise<void> {
  const next = title.trim()
  if (!next) return
  await actions.documents.update(id, { title: next })
}

export async function removeDoc(id: string): Promise<void> {
  const doc = entities.documents.value.find((candidate) => candidate.id === id)
  await actions.documents.remove(id)
  if (selectedDoc.value?.id === id) selectDoc(null)
  toast('已删除' + (doc?.kind === 'folder' ? '文件夹' : '文档'))
}
