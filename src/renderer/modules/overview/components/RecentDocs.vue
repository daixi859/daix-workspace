<script setup lang="ts">
import type { Doc } from '@shared/types'
import { formatDateTime } from '@renderer/lib/date'
import { FileText } from '@lucide/vue'
import UiListRow from '@renderer/ui/UiListRow.vue'

defineProps<{ docs: Doc[] }>()
defineEmits<{ open: [id: string] }>()
</script>

<template>
  <ul class="rd">
    <li v-for="doc in docs" :key="doc.id">
      <UiListRow @click="$emit('open', doc.id)">
        <template #prefix><FileText class="rd__icon" aria-hidden="true" /></template>
        {{ doc.title }}
        <template #trailing>
          <span class="rd__time">{{ formatDateTime(doc.updatedAt) }}</span>
        </template>
      </UiListRow>
    </li>
    <li v-if="docs.length === 0" class="rd__empty">还没有更新过的文档</li>
  </ul>
</template>

<style>
.rd {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.rd__icon {
  width: 13px;
  height: 13px;
  color: var(--color-text-tertiary);
}

.rd__time {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.rd__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>
