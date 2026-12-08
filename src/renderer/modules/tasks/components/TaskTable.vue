<script setup lang="ts">
import type { Task } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { formatDue, today } from '@renderer/lib/date'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiCheckbox from '@renderer/ui/UiCheckbox.vue'
import UiEmpty from '@renderer/ui/UiEmpty.vue'
import UiPriority from '@renderer/ui/UiPriority.vue'
import UiTag from '@renderer/ui/UiTag.vue'
import UiTaskStatusIcon from '@renderer/ui/UiTaskStatusIcon.vue'
import {
  allChecked,
  checkedIds,
  groups,
  select,
  selectedId,
  toggleChecked,
  toggleCheckAll,
  updateTask,
  visibleTasks,
} from '../state'
import { Inbox } from '@lucide/vue'

function projectName(task: Task): string {
  return task.projectId
    ? (entities.projects.value.find((project) => project.id === task.projectId)?.name ?? '')
    : ''
}

function tagOf(tagId: string) {
  return entities.tags.value.find((tag) => tag.id === tagId) ?? null
}

function memberOf(memberId: string | null) {
  return entities.members.value.find((member) => member.id === memberId) ?? null
}

async function toggleDone(task: Task): Promise<void> {
  await updateTask(task.id, { status: task.status === 'done' ? 'todo' : 'done' })
}
</script>

<template>
  <div class="task-table-wrap">
    <table v-if="visibleTasks.length > 0" class="task-table">
      <colgroup>
        <col style="width: 34px" />
        <col style="width: 40px" />
        <col />
        <col style="width: 116px" />
        <col style="width: 132px" />
        <col style="width: 64px" />
        <col style="width: 78px" />
        <col style="width: 86px" />
      </colgroup>
      <thead>
        <tr>
          <th class="task-table__check">
            <UiCheckbox
              :model-value="allChecked"
              :indeterminate="checkedIds.length > 0 && !allChecked"
              label="全选可见任务"
              @update:model-value="toggleCheckAll"
            />
          </th>
          <th aria-label="状态"></th>
          <th scope="col">任务</th>
          <th scope="col">项目</th>
          <th scope="col">标签</th>
          <th scope="col">优先级</th>
          <th scope="col">负责人</th>
          <th scope="col">截止日期</th>
        </tr>
      </thead>
      <tbody v-for="group in groups" :key="group.key">
        <tr class="task-group-row">
          <th colspan="8">
            <span class="task-group-row__label">{{ group.label }}</span>
            <span class="task-group-row__count">{{ group.tasks.length }}</span>
          </th>
        </tr>
        <tr
          v-for="task in group.tasks"
          :key="task.id"
          class="task-row"
          :class="{
            'is-selected': selectedId === task.id,
            'is-done': task.status === 'done',
            'is-checked': checkedIds.includes(task.id),
          }"
          tabindex="0"
          @click="select(task.id)"
          @keydown.enter.prevent="select(task.id)"
        >
          <td class="task-table__check" @click.stop>
            <UiCheckbox
              :model-value="checkedIds.includes(task.id)"
              :label="'选择任务 ' + task.title"
              @update:model-value="toggleChecked(task.id)"
            />
          </td>
          <td class="task-table__status" @click.stop>
            <button
              type="button"
              class="task-status-toggle"
              :aria-label="task.status === 'done' ? '标记为待办' : '标记为已完成'"
              @click="toggleDone(task)"
            >
              <UiTaskStatusIcon :status="task.status" />
            </button>
          </td>
          <td class="task-table__title">
            <span class="task-title">{{ task.title }}</span>
            <span class="task-key">{{ task.key }}</span>
          </td>
          <td class="task-table__project">
            <span v-if="projectName(task)" class="task-project">{{ projectName(task) }}</span>
            <span v-else class="task-muted">—</span>
          </td>
          <td class="task-table__tags">
            <UiTag
              v-for="tagId in task.tagIds.slice(0, 2)"
              :key="tagId"
              :color="tagOf(tagId)?.color ?? 'slate'"
            >
              {{ tagOf(tagId)?.name }}
            </UiTag>
            <span v-if="task.tagIds.length > 2" class="task-muted"
              >+{{ task.tagIds.length - 2 }}</span
            >
          </td>
          <td class="task-table__priority"><UiPriority :level="task.priority" /></td>
          <td class="task-table__assignee">
            <UiAvatar
              v-if="memberOf(task.assigneeId)"
              :name="memberOf(task.assigneeId)!.name"
              :color="memberOf(task.assigneeId)!.color"
              size="sm"
            />
            <span v-else class="task-muted">未分配</span>
          </td>
          <td
            class="task-table__due"
            :class="{
              'is-overdue':
                task.status !== 'done' && task.dueDate !== null && task.dueDate < today(),
            }"
          >
            {{ task.dueDate ? formatDue(task.dueDate) : '未定' }}
          </td>
        </tr>
      </tbody>
    </table>

    <UiEmpty
      v-else
      :icon="Inbox"
      title="没有符合条件的任务"
      description="换一个视图，或者新建一条任务。"
    />
  </div>
</template>

<style>
.task-table-wrap {
  min-height: 100%;
}

.task-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
}

.task-table thead th {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
  height: var(--table-head-h);
  padding-inline: var(--table-cell-px);
  border-block-end: var(--hairline) solid var(--table-border);
  background: var(--table-head-bg);
  color: var(--table-head-fg);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  text-align: start;
  white-space: nowrap;
}

.task-table thead th:first-child {
  padding-inline-start: var(--page-pad);
}

.task-table thead th:last-child {
  padding-inline-end: var(--page-pad);
}

.task-group-row th {
  height: 28px;
  padding-inline: var(--page-pad);
  border-block-end: var(--hairline) solid var(--table-border);
  background: var(--color-bg-canvas);
  text-align: start;
}

.task-group-row__label {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}

.task-group-row__count {
  margin-inline-start: var(--space-3);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.task-row {
  height: var(--row-h);
  cursor: default;
}

.task-row td {
  padding-inline: var(--table-cell-px);
  border-block-end: var(--hairline) solid var(--table-border);
  font-size: var(--text-sm);
  white-space: nowrap;
}

.task-row td:first-child {
  padding-inline-start: var(--page-pad);
}

.task-row td:last-child {
  padding-inline-end: var(--page-pad);
}

.task-row:hover {
  background: var(--row-bg-hover);
}

.task-row.is-selected,
.task-row.is-checked {
  background: var(--row-bg-selected);
}

.task-row.is-selected td:first-child {
  box-shadow: inset 2px 0 0 var(--accent-solid);
}

.task-table__check {
  text-align: center;
}

.task-table__status {
  padding-inline: 0 !important;
}

.task-status-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-sm);
}

.task-status-toggle:hover {
  background: var(--color-bg-hover);
}

.task-table__title {
  display: flex;
  align-items: baseline;
  gap: var(--space-4);
  min-width: 0;
  overflow: hidden;
}

.task-title {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: var(--text-md);
  color: var(--color-text-primary);
}

.task-row.is-done .task-title {
  color: var(--color-text-tertiary);
  text-decoration: line-through;
  text-decoration-color: var(--color-border-strong);
}

.task-key {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.task-project {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
  text-overflow: ellipsis;
}

.task-muted {
  color: var(--color-text-tertiary);
}

.task-table__tags {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  overflow: hidden;
}

.task-table__priority {
  text-align: center;
}

.task-table__assignee {
  text-align: center;
}

.task-table__due {
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.task-table__due.is-overdue {
  color: var(--color-danger);
}

.task-status-toggle:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}
</style>
