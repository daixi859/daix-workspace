<script setup lang="ts">
import type { Doc } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { formatDateTime } from '@renderer/lib/date'
import { FileText } from '@lucide/vue'
import UiAvatar from '@renderer/ui/UiAvatar.vue'

defineProps<{ docs: Doc[] }>()
defineEmits<{ open: [id: string] }>()

function authorOf(authorId: string | null) {
  return entities.members.value.find((member) => member.id === authorId) ?? null
}
</script>

<template>
  <ul class="rd">
    <li v-for="doc in docs" :key="doc.id">
      <button type="button" class="rd__row" @click="$emit('open', doc.id)">
        <FileText class="rd__icon" aria-hidden="true" />
        <span class="rd__title">{{ doc.title }}</span>
        <UiAvatar
          v-if="authorOf(doc.authorId)"
          :name="authorOf(doc.authorId)!.name"
          :color="authorOf(doc.authorId)!.color"
          size="sm"
        />
        <span class="rd__time">{{ formatDateTime(doc.updatedAt) }}</span>
      </button>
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

.rd__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  min-height: 28px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  text-align: start;
}

.rd__row:hover {
  background: var(--color-bg-hover);
}

.rd__icon {
  width: 13px;
  height: 13px;
  color: var(--color-text-tertiary);
}

.rd__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-sm);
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
