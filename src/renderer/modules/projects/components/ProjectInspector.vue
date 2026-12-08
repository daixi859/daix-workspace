<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, Check, MousePointer2, Plus, Trash2 } from '@lucide/vue'
import type { Priority, ProjectStatus } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { projectProgress, projectTasks } from '@renderer/data/selectors'
import { formatDay } from '@renderer/lib/date'
import { manifestById } from '@renderer/shell/registry'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiEmpty from '@renderer/ui/UiEmpty.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import UiProgress from '@renderer/ui/UiProgress.vue'
import UiSelect from '@renderer/ui/UiSelect.vue'
import UiTag from '@renderer/ui/UiTag.vue'
import UiTaskStatusIcon from '@renderer/ui/UiTaskStatusIcon.vue'
import UiTextarea from '@renderer/ui/UiTextarea.vue'
import {
  STATUS_LABEL,
  activeViewId,
  removeProject,
  selectedId,
  selectedProject,
  updateProject,
} from '../state'

const router = useRouter()
const project = selectedProject
const name = ref('')
const description = ref('')
const confirming = ref(false)

watch(
  project,
  (next) => {
    name.value = next?.name ?? ''
    description.value = next?.description ?? ''
  },
  { immediate: true },
)

const STATUS_OPTIONS = (Object.keys(STATUS_LABEL) as ProjectStatus[]).map((status) => ({
  value: status,
  label: STATUS_LABEL[status],
}))

const PRIORITY_OPTIONS = [
  { value: 'urgent', label: '紧急' },
  { value: 'high', label: '高' },
  { value: 'medium', label: '中' },
  { value: 'low', label: '低' },
]

const ownerOptions = computed(() => [
  { value: 'none', label: '未分配' },
  ...entities.members.value.map((member) => ({ value: member.id, label: member.name })),
])

const tags = computed(() => entities.tags.value)
const progress = computed(() => (project.value ? projectProgress(project.value.id) : null))
const tasks = computed(() => (project.value ? projectTasks(project.value.id).slice(0, 6) : []))

function tagOf(tagId: string) {
  return entities.tags.value.find((tag) => tag.id === tagId) ?? null
}

async function saveName(): Promise<void> {
  if (!project.value) return
  const next = name.value.trim()
  if (!next || next === project.value.name) {
    name.value = project.value.name
    return
  }
  await updateProject(project.value.id, { name: next })
}

async function saveDescription(): Promise<void> {
  if (!project.value || description.value === project.value.description) return
  await updateProject(project.value.id, { description: description.value })
}

function setStatus(value: string): void {
  if (project.value) void updateProject(project.value.id, { status: value as ProjectStatus })
}

function setPriority(value: string): void {
  if (project.value) void updateProject(project.value.id, { priority: value as Priority })
}

function setOwner(value: string): void {
  if (project.value)
    void updateProject(project.value.id, { ownerId: value === 'none' ? null : value })
}

function setStart(value: string): void {
  if (project.value) void updateProject(project.value.id, { startDate: value || null })
}

function setDue(value: string): void {
  if (project.value) void updateProject(project.value.id, { dueDate: value || null })
}

async function toggleTag(tagId: string): Promise<void> {
  if (!project.value) return
  const tagIds = project.value.tagIds.includes(tagId)
    ? project.value.tagIds.filter((id) => id !== tagId)
    : [...project.value.tagIds, tagId]
  await updateProject(project.value.id, { tagIds })
}

function openTask(id: string): void {
  activeViewId.value = 'pv-all'
  selectedId.value = null
  void router.push('/tasks')
  manifestById.get('tasks')?.reveal?.('task', id)
}

async function confirmRemove(): Promise<void> {
  if (!project.value) return
  await removeProject(project.value.id)
  confirming.value = false
  toast('项目已删除')
}
</script>

<template>
  <div v-if="project" class="inspector-form">
    <input
      v-model="name"
      class="inspector-title"
      aria-label="项目名称"
      spellcheck="false"
      @blur="saveName"
      @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
    />
    <p class="inspector-key">{{ project.key }} · {{ STATUS_LABEL[project.status] }}</p>

    <div class="project-progress-block">
      <div class="project-progress-block__head">
        <span>进度</span>
        <span class="project-progress-block__value">
          {{ progress?.done ?? 0 }}/{{ progress?.total ?? 0 }} 个任务
        </span>
      </div>
      <UiProgress :value="progress?.ratio ?? 0" :label="project.name + '进度'" />
      <p class="project-progress-block__hint">
        {{ project.dueDate ? '截止 ' + formatDay(project.dueDate) : '未设置截止日期' }}
      </p>
    </div>

    <div class="inspector-fields">
      <div class="inspector-field">
        <span class="inspector-field__label">状态</span>
        <UiSelect
          :model-value="project.status"
          :options="STATUS_OPTIONS"
          label="状态"
          size="sm"
          @update:model-value="setStatus"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">优先级</span>
        <UiSelect
          :model-value="project.priority"
          :options="PRIORITY_OPTIONS"
          label="优先级"
          size="sm"
          @update:model-value="setPriority"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">负责人</span>
        <UiSelect
          :model-value="project.ownerId ?? 'none'"
          :options="ownerOptions"
          label="负责人"
          size="sm"
          @update:model-value="setOwner"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">开始</span>
        <UiInput
          :model-value="project.startDate ?? ''"
          type="date"
          label="开始日期"
          @update:model-value="setStart"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">截止</span>
        <UiInput
          :model-value="project.dueDate ?? ''"
          type="date"
          label="截止日期"
          @update:model-value="setDue"
        />
      </div>
    </div>

    <div class="field">
      <span class="field__label">标签</span>
      <div class="inspector-tags">
        <UiTag
          v-for="tagId in project.tagIds"
          :key="tagId"
          :color="tagOf(tagId)?.color ?? 'slate'"
          :label="tagOf(tagId)?.name"
          removable
          @remove="toggleTag(tagId)"
        >
          {{ tagOf(tagId)?.name }}
        </UiTag>
        <UiMenu align="start">
          <template #trigger="{ trigger }">
            <button v-bind="trigger" type="button" class="inspector-tag-add">
              <Plus aria-hidden="true" />
              添加标签
            </button>
          </template>
          <UiMenuItem
            v-for="tag in tags"
            :key="tag.id"
            role="menuitemcheckbox"
            :checked="project.tagIds.includes(tag.id)"
            keep-open
            @select="toggleTag(tag.id)"
          >
            <template #check>
              <Check v-if="project.tagIds.includes(tag.id)" />
            </template>
            {{ tag.name }}
          </UiMenuItem>
        </UiMenu>
      </div>
    </div>

    <div class="field">
      <span class="field__label">说明</span>
      <UiTextarea
        v-model="description"
        :rows="4"
        label="项目说明"
        placeholder="目标、范围、验收标准…"
        @blur="saveDescription"
      />
    </div>

    <div class="field">
      <span class="field__label">任务</span>
      <ul v-if="tasks.length > 0" class="inspector-tasks">
        <li v-for="task in tasks" :key="task.id">
          <button type="button" class="inspector-task" @click="openTask(task.id)">
            <UiTaskStatusIcon :status="task.status" />
            <span class="inspector-task__title">{{ task.title }}</span>
            <ArrowRight class="inspector-task__arrow" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <p v-else class="inspector-task__empty">还没有任务，去任务模块新建一条。</p>
    </div>

    <div class="inspector-foot">
      <span class="inspector-foot__spacer"></span>
      <UiButton variant="ghost" size="sm" :icon="Trash2" @click="confirming = true">删除</UiButton>
    </div>

    <UiDialog
      v-model:open="confirming"
      title="删除项目？"
      :description="'「' + project.name + '」删除后，项目下的任务会变成未归属。'"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirming = false">取消</UiButton>
        <UiButton variant="danger" @click="confirmRemove">删除项目</UiButton>
      </template>
    </UiDialog>
  </div>

  <UiEmpty
    v-else
    :icon="MousePointer2"
    title="未选择项目"
    description="在表格里点一行项目，这里会显示它的详情与任务。"
  />
</template>

<style>
.project-progress-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-raised);
}

.project-progress-block__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.project-progress-block__value {
  font-variant-numeric: tabular-nums;
}

.project-progress-block__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.inspector-tasks {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.inspector-task {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 26px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  text-align: start;
}

.inspector-task:hover {
  background: var(--color-bg-hover);
}

.inspector-task__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: var(--text-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.inspector-task__arrow {
  width: 12px;
  height: 12px;
  color: var(--color-text-tertiary);
}

.inspector-task__empty {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}
</style>
