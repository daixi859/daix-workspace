<script setup lang="ts">
import type { Task } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { formatDue, overdueDays, today } from '@renderer/lib/date'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiPriority from '@renderer/ui/UiPriority.vue'
import UiTaskStatusIcon from '@renderer/ui/UiTaskStatusIcon.vue'

withDefaults(defineProps<{ tasks: Task[]; empty: string; showOverdue?: boolean }>(), {
  showOverdue: false,
})

defineEmits<{ open: [id: string] }>()

function projectName(projectId: string | null): string {
  if (!projectId) return ''
  return entities.projects.value.find((project) => project.id === projectId)?.name ?? ''
}

function memberOf(assigneeId: string | null) {
  return entities.members.value.find((member) => member.id === assigneeId) ?? null
}
</script>

<template>
  <ul class="tl">
    <li v-for="task in tasks" :key="task.id">
      <button type="button" class="tl__row" @click="$emit('open', task.id)">
        <UiTaskStatusIcon :status="task.status" />
        <span class="tl__title">{{ task.title }}</span>
        <span v-if="projectName(task.projectId)" class="tl__project">{{
          projectName(task.projectId)
        }}</span>
        <UiPriority :level="task.priority" />
        <UiAvatar
          v-if="memberOf(task.assigneeId)"
          :name="memberOf(task.assigneeId)!.name"
          :color="memberOf(task.assigneeId)!.color"
          size="sm"
        />
        <span
          class="tl__due"
          :class="{ 'is-overdue': showOverdue && task.dueDate && task.dueDate < today() }"
        >
          {{
            showOverdue && task.dueDate
              ? '逾期 ' + overdueDays(task.dueDate) + ' 天'
              : task.dueDate
                ? formatDue(task.dueDate)
                : '未定'
          }}
        </span>
      </button>
    </li>
    <li v-if="tasks.length === 0" class="tl__empty">{{ empty }}</li>
  </ul>
</template>

<style>
.tl {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.tl__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  min-height: 28px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  text-align: start;
}

.tl__row:hover {
  background: var(--color-bg-hover);
}

.tl__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-sm);
}

.tl__project {
  max-width: 90px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.tl__due {
  width: 64px;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  text-align: end;
  white-space: nowrap;
}

.tl__due.is-overdue {
  color: var(--color-danger);
}

.tl__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>
