/** 领域对象：与主进程、预加载、渲染进程共享的纯类型。 */

export const MODULE_IDS = ['overview', 'docs', 'settings'] as const
export type ModuleId = (typeof MODULE_IDS)[number]

export type TagColor = 'slate' | 'red' | 'amber' | 'green' | 'teal' | 'blue' | 'violet'

/** 标签：全工作台共享的分类标记。 */
export interface Tag {
  id: string
  name: string
  color: TagColor
}

/** 文档：一篇 Markdown 文档，或一个文件夹；按树组织。 */
export interface Doc {
  id: string
  title: string
  parentId: string | null
  kind: 'folder' | 'doc'
  content: string
  tagIds: string[]
  createdAt: string
  updatedAt: string
  order: number
}

export interface Snapshot {
  documents: Doc[]
  tags: Tag[]
}
