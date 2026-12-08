<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@lucide/vue'
import type { Task, TaskStatus } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { formatDue, today } from '@renderer/lib/date'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiPriority from '@renderer/ui/UiPriority.vue'
import UiTag from '@renderer/ui/UiTag.vue'
import UiTaskStatusIcon from '@renderer/ui/UiTaskStatusIcon.vue'
import {
  createOpen,
  createStatus,
  draggingId,
  dropStatus,
  groups,
  moveTask,
  select,
  selectedId,
} from '../state'

const columns = computed(() => groups.value)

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

function onDragStart(event: DragEvent, task: Task): void {
  draggingId.value = task.id
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', task.id)
    event.dataTransfer.effectAllowed = 'move'
  }
}

function onDragEnd(): void {
  draggingId.value = null
  dropStatus.value = null
}

function onDragOver(event: DragEvent, status: TaskStatus): void {
  if (!draggingId.value) return
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  dropStatus.value = status
}

async function onDrop(status: TaskStatus): Promise<void> {
  const id = draggingId.value
  dropStatus.value = null
  draggingId.value = null
  if (!id) return
  const task = entities.tasks.value.find((candidate) => candidate.id === id)
  if (task) await moveTask(task, status)
}

function openCreate(status: TaskStatus): void {
  createStatus.value = status
  createOpen.value = true
}
</script>

<template>
  <div class="board">
    <section
      v-for="column in columns"
      :key="column.key"
      class="board__column"
      :class="{ 'is-drop-target': dropStatus === column.key }"
      @dragover="onDragOver($event, column.key as TaskStatus)"
      @dragleave="dropStatus = null"
      @drop.prevent="onDrop(column.key as TaskStatus)"
    >
      <header class="board__head">
        <UiTaskStatusIcon :status="column.key as TaskStatus" />
        <h3 class="board__title">{{ column.label }}</h3>
        <span class="board__count">{{ column.tasks.length }}</span>
        <UiIconButton
          :icon="Plus"
          :label="'在' + column.label + '新建任务'"
          size="sm"
          @click="openCreate(column.key as TaskStatus)"
        />
      </header>

      <div class="board__cards">
        <article
          v-for="task in column.tasks"
          :key="task.id"
          class="board-card"
          :class="{
            'is-selected': selectedId === task.id,
            'is-dragging': draggingId === task.id,
            'is-done': task.status === 'done',
          }"
          role="button"
          tabindex="0"
          draggable="true"
          :aria-label="'任务 ' + task.title"
          @dragstart="onDragStart($event, task)"
          @dragend="onDragEnd"
          @click="select(task.id)"
          @keydown.enter.prevent="select(task.id)"
        >
          <p class="board-card__title">{{ task.title }}</p>
          <div class="board-card__meta">
            <UiTag
              v-for="tagId in task.tagIds.slice(0, 2)"
              :key="tagId"
              :color="tagOf(tagId)?.color ?? 'slate'"
            >
              {{ tagOf(tagId)?.name }}
            </UiTag>
            <span v-if="projectName(task)" class="board-card__project">{{
              projectName(task)
            }}</span>
          </div>
          <div class="board-card__foot">
            <UiPriority :level="task.priority" />
            <span
              class="board-card__due"
              :class="{
                'is-overdue':
                  task.status !== 'done' && task.dueDate !== null && task.dueDate < today(),
              }"
            >
              {{ task.dueDate ? formatDue(task.dueDate) : '未定' }}
            </span>
            <UiAvatar
              v-if="memberOf(task.assigneeId)"
              :name="memberOf(task.assigneeId)!.name"
              :color="memberOf(task.assigneeId)!.color"
              size="sm"
            />
          </div>
        </article>
        <p v-if="column.tasks.length === 0" class="board__empty">拖动任务到这里</p>
      </div>
    </section>
  </div>
</template>

<style>
.board {
  display: flex;
  gap: var(--board-col-gap);
  align-items: flex-start;
  min-width: min-content;
  padding: var(--page-pad);
}

.board__column {
  display: flex;
  flex-direction: column;
  flex: 1 1 var(--board-col-w);
  min-width: 236px;
  max-width: 360px;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
  transition: background-color var(--duration-fast) var(--ease-out);
}

.board__column.is-drop-target {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.board__head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: 38px;
  padding-inline: var(--panel-pad) var(--space-3);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.board__title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.board__count {
  flex: 1;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.board__cards {
  display: flex;
  flex-direction: column;
  gap: var(--board-card-gap);
  min-height: 60px;
  padding: var(--board-card-gap);
}

.board-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--board-card-pad);
  border: var(--hairline) solid var(--board-card-border);
  border-radius: var(--board-card-radius);
  background: var(--board-card-bg);
  cursor: grab;
}

.board-card:hover {
  border-color: var(--color-border-strong);
}

.board-card:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -1px;
}

.board-card.is-selected {
  border-color: var(--accent-border);
  box-shadow: inset 0 0 0 1px var(--accent-border);
}

.board-card.is-dragging {
  opacity: 0.4;
}

.board-card__title {
  font-size: var(--text-md);
  line-height: var(--leading-tight);
}

.board-card.is-done .board-card__title {
  color: var(--color-text-tertiary);
  text-decoration: line-through;
  text-decoration-color: var(--color-border-strong);
}

.board-card__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.board-card__project {
  overflow: hidden;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.board-card__foot {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.board-card__due {
  flex: 1;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.board-card__due.is-overdue {
  color: var(--color-danger);
}

.board__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>
