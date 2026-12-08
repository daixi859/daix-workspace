<script setup lang="ts">
import { computed } from 'vue'
import type { Project } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { formatDayCompact } from '@renderer/lib/date'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiProgress from '@renderer/ui/UiProgress.vue'

const props = withDefaults(defineProps<{ projects: Project[]; detailed?: boolean }>(), {
  detailed: false,
})

defineEmits<{ open: [id: string] }>()

const rows = computed(() =>
  props.projects.map((project) => {
    const tasks = entities.tasks.value.filter((task) => task.projectId === project.id)
    const done = tasks.filter((task) => task.status === 'done').length
    const doing = tasks.filter((task) => task.status === 'doing').length
    const todo = tasks.length - done - doing
    const owner = entities.members.value.find((member) => member.id === project.ownerId) ?? null
    return {
      project,
      owner,
      done,
      doing,
      todo,
      total: tasks.length,
      ratio: tasks.length ? done / tasks.length : 0,
    }
  }),
)
</script>

<template>
  <ul class="pp-list">
    <li v-for="row in rows" :key="row.project.id" class="pp-row">
      <button type="button" class="pp-row__main" @click="$emit('open', row.project.id)">
        <span class="pp-row__name">{{ row.project.name }}</span>
        <span class="pp-row__key">{{ row.project.key }}</span>
      </button>
      <UiAvatar v-if="row.owner" :name="row.owner.name" :color="row.owner.color" size="sm" />
      <div class="pp-row__bar">
        <UiProgress v-if="!detailed" :value="row.ratio" :label="row.project.name + '进度'" />
        <div v-else class="pp-stack" :aria-label="row.project.name + '任务构成'">
          <span
            v-if="row.done"
            class="pp-stack__seg is-done"
            :style="{ inlineSize: (row.done / Math.max(1, row.total)) * 100 + '%' }"
          ></span>
          <span
            v-if="row.doing"
            class="pp-stack__seg is-doing"
            :style="{ inlineSize: (row.doing / Math.max(1, row.total)) * 100 + '%' }"
          ></span>
          <span
            v-if="row.todo"
            class="pp-stack__seg is-todo"
            :style="{ inlineSize: (row.todo / Math.max(1, row.total)) * 100 + '%' }"
          ></span>
        </div>
      </div>
      <span class="pp-row__count">{{ row.done }}/{{ row.total }}</span>
      <span class="pp-row__due">{{
        row.project.dueDate ? formatDayCompact(row.project.dueDate) : '未定'
      }}</span>
    </li>
    <li v-if="rows.length === 0" class="pp-empty">没有进行中的项目</li>
  </ul>
</template>

<style>
.pp-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.pp-row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-height: 30px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
}

.pp-row:hover {
  background: var(--color-bg-hover);
}

.pp-row__main {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  flex: 0 1 200px;
  min-width: 0;
  text-align: start;
}

.pp-row__name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-sm);
}

.pp-row__key {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.pp-row__bar {
  flex: 1;
  min-width: 60px;
}

.pp-row__count {
  width: 44px;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.pp-row__due {
  width: 62px;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  text-align: end;
}

.pp-stack {
  display: flex;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--color-border-subtle);
  overflow: hidden;
}

.pp-stack__seg {
  height: 100%;
}

.pp-stack__seg.is-done {
  background: var(--color-success);
}

.pp-stack__seg.is-doing {
  background: var(--color-info);
}

.pp-stack__seg.is-todo {
  background: var(--color-border-strong);
}

.pp-empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>
