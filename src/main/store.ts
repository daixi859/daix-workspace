/** 主进程里的 mock 数据：实现数据服务的全部读写，并把结果存到用户目录，重启后仍在。 */
import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import type {
  DocPatch,
  MemberPatch,
  NewDoc,
  NewProject,
  NewProjectView,
  NewTag,
  NewTask,
  NewTaskView,
  ProjectPatch,
  TaskPatch,
} from '@shared/api'
import type {
  Doc,
  Member,
  Project,
  ProjectView,
  Snapshot,
  Tag,
  Task,
  TaskView,
} from '@shared/types'
import { createSeed } from './seed'

const DATA_VERSION = 1

interface Persisted {
  version: number
  data: Snapshot
}

function nextKey(items: { key: string }[], prefix: string): string {
  const max = items.reduce((acc, item) => {
    const n = Number.parseInt(item.key.slice(prefix.length), 10)
    return Number.isFinite(n) && n > acc ? n : acc
  }, 0)
  return `${prefix}${max + 1}`
}

function nextOrder(items: { order: number }[]): number {
  return items.reduce((acc, item) => Math.max(acc, item.order), -1) + 1
}

function nextColor(members: Member[]): number {
  const used = new Set(members.map((m) => m.color))
  for (let color = 1; color <= 6; color += 1) if (!used.has(color)) return color
  return (members.length % 6) + 1
}

export class MockStore {
  private data: Snapshot
  private readonly file: string

  constructor() {
    this.file = join(app.getPath('userData'), 'mock-data.json')
    this.data = this.load()
  }

  private load(): Snapshot {
    try {
      if (!existsSync(this.file)) return createSeed()
      const parsed = JSON.parse(readFileSync(this.file, 'utf8')) as Persisted
      if (parsed.version !== DATA_VERSION) return createSeed()
      return parsed.data
    } catch {
      return createSeed()
    }
  }

  private persist(): void {
    const payload: Persisted = { version: DATA_VERSION, data: this.data }
    const tmp = `${this.file}.tmp`
    writeFileSync(tmp, JSON.stringify(payload))
    renameSync(tmp, this.file)
  }

  snapshot(): Snapshot {
    return structuredClone(this.data)
  }

  reset(): Snapshot {
    this.data = createSeed()
    this.persist()
    return this.snapshot()
  }

  private find<T extends { id: string }>(items: T[], id: string, label: string): T {
    const item = items.find((candidate) => candidate.id === id)
    if (!item) throw new Error(`${label}不存在：${id}`)
    return item
  }

  // ── 任务 ──────────────────────────────────────────────
  createTask(input: NewTask): Task {
    const now = new Date().toISOString()
    const status = input.status ?? 'todo'
    const task: Task = {
      id: randomUUID(),
      key: nextKey(this.data.tasks, 'T-'),
      title: input.title.trim(),
      description: input.description ?? '',
      status,
      priority: input.priority ?? 'medium',
      assigneeId: input.assigneeId ?? null,
      projectId: input.projectId ?? null,
      tagIds: input.tagIds ?? [],
      dueDate: input.dueDate ?? null,
      createdAt: now,
      updatedAt: now,
      completedAt: status === 'done' ? now : null,
      order: input.order ?? nextOrder(this.data.tasks.filter((t) => t.status === status)),
    }
    this.data.tasks.push(task)
    this.persist()
    return structuredClone(task)
  }

  updateTask(id: string, patch: TaskPatch): Task {
    const task = this.find(this.data.tasks, id, '任务')
    const now = new Date().toISOString()
    if (patch.status !== undefined && patch.status !== task.status) {
      task.completedAt = patch.status === 'done' ? now : null
    }
    Object.assign(task, patch, { updatedAt: now })
    this.persist()
    return structuredClone(task)
  }

  removeTask(id: string): void {
    this.data.tasks = this.data.tasks.filter((task) => task.id !== id)
    this.persist()
  }

  // ── 项目 ──────────────────────────────────────────────
  createProject(input: NewProject): Project {
    const now = new Date().toISOString()
    const project: Project = {
      id: randomUUID(),
      key: nextKey(this.data.projects, 'P-'),
      name: input.name.trim(),
      description: input.description ?? '',
      status: input.status ?? 'planning',
      priority: input.priority ?? 'medium',
      ownerId: input.ownerId ?? null,
      tagIds: input.tagIds ?? [],
      startDate: input.startDate ?? null,
      dueDate: input.dueDate ?? null,
      createdAt: now,
      updatedAt: now,
    }
    this.data.projects.push(project)
    this.persist()
    return structuredClone(project)
  }

  updateProject(id: string, patch: ProjectPatch): Project {
    const project = this.find(this.data.projects, id, '项目')
    Object.assign(project, patch, { updatedAt: new Date().toISOString() })
    this.persist()
    return structuredClone(project)
  }

  removeProject(id: string): void {
    this.data.projects = this.data.projects.filter((project) => project.id !== id)
    for (const task of this.data.tasks) if (task.projectId === id) task.projectId = null
    this.persist()
  }

  // ── 文档 ──────────────────────────────────────────────
  createDoc(input: NewDoc): Doc {
    const now = new Date().toISOString()
    const siblings = this.data.documents.filter((doc) => doc.parentId === (input.parentId ?? null))
    const doc: Doc = {
      id: randomUUID(),
      title: input.title.trim(),
      parentId: input.parentId ?? null,
      kind: input.kind,
      content: input.content ?? (input.kind === 'doc' ? `# ${input.title.trim()}\n\n` : ''),
      authorId: input.authorId ?? null,
      tagIds: input.tagIds ?? [],
      createdAt: now,
      updatedAt: now,
      order: input.order ?? nextOrder(siblings),
    }
    this.data.documents.push(doc)
    this.persist()
    return structuredClone(doc)
  }

  updateDoc(id: string, patch: DocPatch): Doc {
    const doc = this.find(this.data.documents, id, '文档')
    Object.assign(doc, patch, { updatedAt: new Date().toISOString() })
    this.persist()
    return structuredClone(doc)
  }

  removeDoc(id: string): void {
    const removed = new Set<string>([id])
    let grew = true
    while (grew) {
      grew = false
      for (const doc of this.data.documents) {
        if (doc.parentId && removed.has(doc.parentId) && !removed.has(doc.id)) {
          removed.add(doc.id)
          grew = true
        }
      }
    }
    this.data.documents = this.data.documents.filter((doc) => !removed.has(doc.id))
    this.persist()
  }

  // ── 成员 ──────────────────────────────────────────────
  createMember(input: Pick<Member, 'name'> & Partial<Omit<Member, 'id'>>): Member {
    const member: Member = {
      id: randomUUID(),
      name: input.name.trim(),
      role: input.role ?? '',
      color: input.color ?? nextColor(this.data.members),
      isMe: false,
    }
    this.data.members.push(member)
    this.persist()
    return structuredClone(member)
  }

  updateMember(id: string, patch: MemberPatch): Member {
    const member = this.find(this.data.members, id, '成员')
    Object.assign(member, patch, { isMe: member.isMe })
    this.persist()
    return structuredClone(member)
  }

  removeMember(id: string): void {
    const member = this.find(this.data.members, id, '成员')
    if (member.isMe) throw new Error('不能删除本机用户')
    this.data.members = this.data.members.filter((candidate) => candidate.id !== id)
    for (const task of this.data.tasks) if (task.assigneeId === id) task.assigneeId = null
    for (const project of this.data.projects) if (project.ownerId === id) project.ownerId = null
    for (const doc of this.data.documents) if (doc.authorId === id) doc.authorId = null
    this.persist()
  }

  // ── 标签 ──────────────────────────────────────────────
  createTag(input: NewTag): Tag {
    const tag: Tag = { id: randomUUID(), name: input.name.trim(), color: input.color }
    this.data.tags.push(tag)
    this.persist()
    return structuredClone(tag)
  }

  updateTag(id: string, patch: Partial<Tag>): Tag {
    const tag = this.find(this.data.tags, id, '标签')
    Object.assign(tag, patch)
    this.persist()
    return structuredClone(tag)
  }

  removeTag(id: string): void {
    this.data.tags = this.data.tags.filter((tag) => tag.id !== id)
    for (const task of this.data.tasks) task.tagIds = task.tagIds.filter((tagId) => tagId !== id)
    for (const project of this.data.projects)
      project.tagIds = project.tagIds.filter((tagId) => tagId !== id)
    for (const doc of this.data.documents) doc.tagIds = doc.tagIds.filter((tagId) => tagId !== id)
    this.persist()
  }

  // ── 视图 ──────────────────────────────────────────────
  createTaskView(input: NewTaskView): TaskView {
    const view: TaskView = {
      id: randomUUID(),
      name: input.name.trim(),
      builtIn: false,
      scope: input.scope,
      statuses: input.statuses,
      due: input.due,
      order: nextOrder(this.data.taskViews),
    }
    this.data.taskViews.push(view)
    this.persist()
    return structuredClone(view)
  }

  removeTaskView(id: string): void {
    const view = this.find(this.data.taskViews, id, '视图')
    if (view.builtIn) throw new Error('内置视图不能删除')
    this.data.taskViews = this.data.taskViews.filter((candidate) => candidate.id !== id)
    this.persist()
  }

  createProjectView(input: NewProjectView): ProjectView {
    const view: ProjectView = {
      id: randomUUID(),
      name: input.name.trim(),
      builtIn: false,
      scope: input.scope,
      statuses: input.statuses,
      order: nextOrder(this.data.projectViews),
    }
    this.data.projectViews.push(view)
    this.persist()
    return structuredClone(view)
  }

  removeProjectView(id: string): void {
    const view = this.find(this.data.projectViews, id, '视图')
    if (view.builtIn) throw new Error('内置视图不能删除')
    this.data.projectViews = this.data.projectViews.filter((candidate) => candidate.id !== id)
    this.persist()
  }
}
