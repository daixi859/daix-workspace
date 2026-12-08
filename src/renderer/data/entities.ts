/** 实体缓存：渲染进程里按类型存放全部实体的镜像。派生值都从它算。 */
import { computed, shallowRef, type ShallowRef } from 'vue'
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
import { service } from './service'

const tasks = shallowRef<Task[]>([])
const projects = shallowRef<Project[]>([])
const documents = shallowRef<Doc[]>([])
const members = shallowRef<Member[]>([])
const tags = shallowRef<Tag[]>([])
const taskViews = shallowRef<TaskView[]>([])
const projectViews = shallowRef<ProjectView[]>([])
const ready = shallowRef(false)
const loadError = shallowRef<string | null>(null)

function apply(snapshot: Snapshot): void {
  tasks.value = snapshot.tasks
  projects.value = snapshot.projects
  documents.value = snapshot.documents
  members.value = snapshot.members
  tags.value = snapshot.tags
  taskViews.value = snapshot.taskViews
  projectViews.value = snapshot.projectViews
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
  tasks,
  projects,
  documents,
  members,
  tags,
  taskViews,
  projectViews,
  ready,
  loadError,
}

export const me = computed<Member | null>(() => members.value.find((m) => m.isMe) ?? null)

export const memberById = computed(() => new Map(members.value.map((m) => [m.id, m])))
export const tagById = computed(() => new Map(tags.value.map((t) => [t.id, t])))
export const projectById = computed(() => new Map(projects.value.map((p) => [p.id, p])))
export const taskById = computed(() => new Map(tasks.value.map((t) => [t.id, t])))
export const docById = computed(() => new Map(documents.value.map((d) => [d.id, d])))

/** 写操作：先落到数据服务，再用返回结果更新缓存。 */
export const actions = {
  async resetData(): Promise<void> {
    apply(await service.app.reset())
  },

  tasks: {
    async create(input: NewTask): Promise<Task> {
      return replace(tasks, await service.tasks.create(input))
    },
    async update(id: string, patch: TaskPatch): Promise<Task> {
      return replace(tasks, await service.tasks.update(id, patch))
    },
    async remove(id: string): Promise<void> {
      await service.tasks.remove(id)
      drop(tasks, id)
    },
  },

  projects: {
    async create(input: NewProject): Promise<Project> {
      return replace(projects, await service.projects.create(input))
    },
    async update(id: string, patch: ProjectPatch): Promise<Project> {
      return replace(projects, await service.projects.update(id, patch))
    },
    async remove(id: string): Promise<void> {
      await service.projects.remove(id)
      drop(projects, id)
      tasks.value = tasks.value.map((task) =>
        task.projectId === id ? { ...task, projectId: null } : task,
      )
    },
  },

  documents: {
    async create(input: NewDoc): Promise<Doc> {
      return replace(documents, await service.documents.create(input))
    },
    async update(id: string, patch: DocPatch): Promise<Doc> {
      return replace(documents, await service.documents.update(id, patch))
    },
    async remove(id: string): Promise<void> {
      await service.documents.remove(id)
      const removed = new Set<string>([id])
      let grew = true
      while (grew) {
        grew = false
        for (const doc of documents.value) {
          if (doc.parentId && removed.has(doc.parentId) && !removed.has(doc.id)) {
            removed.add(doc.id)
            grew = true
          }
        }
      }
      documents.value = documents.value.filter((doc) => !removed.has(doc.id))
    },
  },

  members: {
    async create(input: Pick<Member, 'name'> & Partial<Omit<Member, 'id'>>): Promise<Member> {
      return replace(members, await service.members.create(input))
    },
    async update(id: string, patch: MemberPatch): Promise<Member> {
      return replace(members, await service.members.update(id, patch))
    },
    async remove(id: string): Promise<void> {
      await service.members.remove(id)
      drop(members, id)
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
      const without = (ids: string[]): string[] => ids.filter((tagId) => tagId !== id)
      tasks.value = tasks.value.map((task) => ({ ...task, tagIds: without(task.tagIds) }))
      projects.value = projects.value.map((project) => ({
        ...project,
        tagIds: without(project.tagIds),
      }))
      documents.value = documents.value.map((doc) => ({ ...doc, tagIds: without(doc.tagIds) }))
    },
  },

  taskViews: {
    async create(input: NewTaskView): Promise<TaskView> {
      return replace(taskViews, await service.taskViews.create(input))
    },
    async remove(id: string): Promise<void> {
      await service.taskViews.remove(id)
      drop(taskViews, id)
    },
  },

  projectViews: {
    async create(input: NewProjectView): Promise<ProjectView> {
      return replace(projectViews, await service.projectViews.create(input))
    },
    async remove(id: string): Promise<void> {
      await service.projectViews.remove(id)
      drop(projectViews, id)
    },
  },
}
