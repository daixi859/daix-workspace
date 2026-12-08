<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, MousePointer2, Plus, Trash2 } from '@lucide/vue'
import type { Priority, TaskStatus } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { formatDateTime } from '@renderer/lib/date'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiEmpty from '@renderer/ui/UiEmpty.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import UiSelect from '@renderer/ui/UiSelect.vue'
import UiTag from '@renderer/ui/UiTag.vue'
import UiTextarea from '@renderer/ui/UiTextarea.vue'
import { PRIORITY_OPTIONS, STATUS_OPTIONS, removeTask, selectedTask, updateTask } from '../state'

const task = selectedTask
const title = ref('')
const description = ref('')
const confirming = ref(false)

watch(
  task,
  (next) => {
    title.value = next?.title ?? ''
    description.value = next?.description ?? ''
  },
  { immediate: true },
)

const memberOptions = computed(() => [
  { value: 'none', label: '未分配' },
  ...entities.members.value.map((member) => ({ value: member.id, label: member.name })),
])

const projectOptions = computed(() => [
  { value: 'none', label: '不属于项目' },
  ...entities.projects.value.map((project) => ({ value: project.id, label: project.name })),
])

const tags = computed(() => entities.tags.value)

function tagOf(tagId: string) {
  return entities.tags.value.find((tag) => tag.id === tagId) ?? null
}

function memberOf(memberId: string | null) {
  return entities.members.value.find((member) => member.id === memberId) ?? null
}

async function saveTitle(): Promise<void> {
  if (!task.value) return
  const next = title.value.trim()
  if (!next || next === task.value.title) {
    title.value = task.value.title
    return
  }
  await updateTask(task.value.id, { title: next })
}

async function saveDescription(): Promise<void> {
  if (!task.value || description.value === task.value.description) return
  await updateTask(task.value.id, { description: description.value })
}

function setStatus(value: string): void {
  if (task.value) void updateTask(task.value.id, { status: value as TaskStatus })
}

function setPriority(value: string): void {
  if (task.value) void updateTask(task.value.id, { priority: value as Priority })
}

function setAssignee(value: string): void {
  if (task.value) void updateTask(task.value.id, { assigneeId: value === 'none' ? null : value })
}

function setProject(value: string): void {
  if (task.value) void updateTask(task.value.id, { projectId: value === 'none' ? null : value })
}

function setDue(value: string): void {
  if (task.value) void updateTask(task.value.id, { dueDate: value || null })
}

async function toggleTag(tagId: string): Promise<void> {
  if (!task.value) return
  const tagIds = task.value.tagIds.includes(tagId)
    ? task.value.tagIds.filter((id) => id !== tagId)
    : [...task.value.tagIds, tagId]
  await updateTask(task.value.id, { tagIds })
}

async function confirmRemove(): Promise<void> {
  if (!task.value) return
  await removeTask(task.value.id)
  confirming.value = false
  toast('任务已删除')
}
</script>

<template>
  <div v-if="task" class="inspector-form">
    <input
      v-model="title"
      class="inspector-title"
      aria-label="任务标题"
      spellcheck="false"
      @blur="saveTitle"
      @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
    />
    <p class="inspector-key">{{ task.key }} · 更新于 {{ formatDateTime(task.updatedAt) }}</p>

    <div class="inspector-fields">
      <div class="inspector-field">
        <span class="inspector-field__label">状态</span>
        <UiSelect
          :model-value="task.status"
          :options="STATUS_OPTIONS"
          label="状态"
          size="sm"
          @update:model-value="setStatus"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">优先级</span>
        <UiSelect
          :model-value="task.priority"
          :options="PRIORITY_OPTIONS"
          label="优先级"
          size="sm"
          @update:model-value="setPriority"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">负责人</span>
        <UiSelect
          :model-value="task.assigneeId ?? 'none'"
          :options="memberOptions"
          label="负责人"
          size="sm"
          @update:model-value="setAssignee"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">项目</span>
        <UiSelect
          :model-value="task.projectId ?? 'none'"
          :options="projectOptions"
          label="项目"
          size="sm"
          @update:model-value="setProject"
        />
      </div>
      <div class="inspector-field">
        <span class="inspector-field__label">截止日期</span>
        <UiInput
          :model-value="task.dueDate ?? ''"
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
          v-for="tagId in task.tagIds"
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
            :checked="task.tagIds.includes(tag.id)"
            keep-open
            @select="toggleTag(tag.id)"
          >
            <template #check>
              <Check v-if="task.tagIds.includes(tag.id)" />
            </template>
            {{ tag.name }}
          </UiMenuItem>
        </UiMenu>
      </div>
    </div>

    <div class="field">
      <span class="field__label">描述</span>
      <UiTextarea
        v-model="description"
        :rows="5"
        label="任务描述"
        placeholder="补充背景、验收标准…"
        @blur="saveDescription"
      />
    </div>

    <div class="inspector-foot">
      <span v-if="memberOf(task.assigneeId)" class="inspector-foot__assignee">
        {{ memberOf(task.assigneeId)!.name }} · {{ memberOf(task.assigneeId)!.role }}
      </span>
      <span class="inspector-foot__spacer"></span>
      <UiButton variant="ghost" size="sm" :icon="Trash2" @click="confirming = true">删除</UiButton>
    </div>

    <UiDialog
      v-model:open="confirming"
      title="删除任务？"
      :description="'「' + task.title + '」删除后无法恢复。'"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirming = false">取消</UiButton>
        <UiButton variant="danger" @click="confirmRemove">删除任务</UiButton>
      </template>
    </UiDialog>
  </div>

  <UiEmpty
    v-else
    :icon="MousePointer2"
    title="未选择任务"
    description="在列表或看板里点一条任务，这里会显示它的详情。"
  />
</template>

<style>
.inspector-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--panel-pad);
}

.inspector-title {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: var(--hairline) solid transparent;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-primary);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.inspector-title:hover {
  border-color: var(--color-border-subtle);
}

.inspector-title:focus-visible {
  border-color: var(--color-focus);
  background: var(--color-bg-sunken);
}

.inspector-key {
  margin-block-start: calc(-1 * var(--space-4));
  padding-inline: var(--space-3);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.inspector-fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.inspector-field {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  gap: var(--space-4);
}

.inspector-field__label {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.inspector-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.inspector-tag-add {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: var(--tag-h);
  padding-inline: var(--tag-px);
  border: var(--hairline) dashed var(--color-border-default);
  border-radius: var(--tag-radius);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.inspector-tag-add:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text-secondary);
}

.inspector-tag-add svg {
  width: 11px;
  height: 11px;
}

.inspector-foot {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding-block-start: var(--space-4);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.inspector-foot__assignee {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.inspector-foot__spacer {
  flex: 1;
}
</style>
