/** 文档与标签：实体写入一律经 Store，返回值带更新后的整行。 */
import type { Doc, DocPatch, NewDoc, NewTag, Tag } from '@workbench/contracts/types'
import type { Store } from './store.ts'

export class DocumentsService {
  constructor(private readonly store: Store) {}

  create(input: NewDoc): Doc {
    return this.store.createDoc(input)
  }

  update(id: string, patch: DocPatch): Doc {
    return this.store.updateDoc(id, patch)
  }

  /** 删除一棵子树（含自身），返回被删的全部 id。 */
  remove(id: string): string[] {
    return this.store.removeDoc(id)
  }
}

export class TagsService {
  constructor(private readonly store: Store) {}

  create(input: NewTag): Tag {
    return this.store.createTag(input)
  }

  update(id: string, patch: Partial<Tag>): Tag {
    return this.store.updateTag(id, patch)
  }

  remove(id: string): void {
    this.store.removeTag(id)
  }
}
