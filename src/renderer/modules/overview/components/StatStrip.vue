<script setup lang="ts">
import { computed } from 'vue'
import { entities } from '@renderer/data/entities'
import { docsUpdatedSince } from '@renderer/data/selectors'
import { startOfWeek, today } from '@renderer/lib/date'

const weekStart = computed(() => startOfWeek(today()))

const docTotal = computed(() => entities.documents.value.filter((doc) => doc.kind === 'doc').length)
const folderTotal = computed(
  () => entities.documents.value.filter((doc) => doc.kind === 'folder').length,
)
const updatedThisWeek = computed(() => docsUpdatedSince(weekStart.value).length)
const taggedDocs = computed(
  () =>
    entities.documents.value.filter((doc) => doc.kind === 'doc' && doc.tagIds.length > 0).length,
)
const wordTotal = computed(() =>
  entities.documents.value.reduce(
    (sum, doc) => sum + (doc.kind === 'doc' ? doc.content.replace(/\s/g, '').length : 0),
    0,
  ),
)

const cells = computed(() => [
  {
    label: '文档',
    value: docTotal.value,
    hint: folderTotal.value + ' 个文件夹',
  },
  {
    label: '本周更新',
    value: updatedThisWeek.value,
    hint: updatedThisWeek.value ? '持续写作中' : '本周还没有更新',
  },
  {
    label: '已打标',
    value: taggedDocs.value,
    hint: entities.tags.value.length + ' 个标签',
  },
  {
    label: '总字数',
    value: wordTotal.value,
    hint: '约 ' + (Math.round(wordTotal.value / 100) / 10).toFixed(1) + ' 千字',
  },
])
</script>

<template>
  <dl class="stat-strip">
    <div v-for="cell in cells" :key="cell.label" class="stat">
      <dt class="stat__label">{{ cell.label }}</dt>
      <dd class="stat__value">{{ cell.value }}</dd>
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

.stat__hint {
  margin: 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
</style>
