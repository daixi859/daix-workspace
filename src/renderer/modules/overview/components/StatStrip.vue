<script setup lang="ts">
import { computed } from 'vue'
import { entities, me } from '@renderer/data/entities'
import { activeProjects, overdueTasks } from '@renderer/data/selectors'
import { overdueDays, startOfWeek, today } from '@renderer/lib/date'

const props = defineProps<{ scope: 'all' | 'mine' }>()

const mine = computed(() => (props.scope === 'mine' ? (me.value?.id ?? null) : null))
const weekStart = computed(() => startOfWeek(today()))

const completedThisWeek = computed(
  () =>
    entities.tasks.value.filter(
      (task) =>
        task.completedAt !== null &&
        task.completedAt.slice(0, 10) >= weekStart.value &&
        (mine.value === null || task.assigneeId === mine.value),
    ).length,
)

const activeCount = computed(
  () =>
    activeProjects.value.filter((project) => mine.value === null || project.ownerId === mine.value)
      .length,
)

const overdueCount = computed(
  () =>
    overdueTasks.value.filter((task) => mine.value === null || task.assigneeId === mine.value)
      .length,
)

const oldestOverdue = computed(() => {
  const list = overdueTasks.value.filter(
    (task) => mine.value === null || task.assigneeId === mine.value,
  )
  if (!list.length) return 0
  return Math.max(...list.map((task) => overdueDays(task.dueDate ?? today())))
})

const docsThisWeek = computed(
  () =>
    entities.documents.value.filter(
      (doc) =>
        doc.kind === 'doc' &&
        doc.updatedAt.slice(0, 10) >= weekStart.value &&
        (mine.value === null || doc.authorId === mine.value),
    ).length,
)

const cells = computed(() => [
  {
    label: props.scope === 'mine' ? '我本周完成' : '本周完成',
    value: completedThisWeek.value,
    hint:
      entities.tasks.value.filter((task) => mine.value === null || task.assigneeId === mine.value)
        .length + ' 条任务',
  },
  {
    label: props.scope === 'mine' ? '我负责的项目' : '进行中项目',
    value: activeCount.value,
    hint: entities.projects.value.length + ' 个项目',
  },
  {
    label: props.scope === 'mine' ? '我的逾期' : '逾期任务',
    value: overdueCount.value,
    hint: overdueCount.value ? '最久 ' + oldestOverdue.value + ' 天' : '没有逾期',
    tone: overdueCount.value ? 'danger' : 'muted',
  },
  {
    label: props.scope === 'mine' ? '我更新的文档' : '本周更新文档',
    value: docsThisWeek.value,
    hint: entities.documents.value.filter((doc) => doc.kind === 'doc').length + ' 篇文档',
  },
])
</script>

<template>
  <dl class="stat-strip">
    <div v-for="cell in cells" :key="cell.label" class="stat">
      <dt class="stat__label">{{ cell.label }}</dt>
      <dd class="stat__value" :data-tone="cell.tone ?? 'default'">{{ cell.value }}</dd>
      <dd class="stat__hint">{{ cell.hint }}</dd>
    </div>
  </dl>
</template>

<style>
.stat-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin: 0;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
  overflow: hidden;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-5) var(--panel-pad);
  border-inline-end: var(--hairline) solid var(--color-border-subtle);
}

.stat:last-child {
  border-inline-end: 0;
}

.stat__label {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.stat__value {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--text-3xl);
  font-variant-numeric: tabular-nums;
  font-weight: var(--weight-semibold);
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.stat__value[data-tone='danger'] {
  color: var(--color-danger);
}

.stat__hint {
  margin: 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
</style>
