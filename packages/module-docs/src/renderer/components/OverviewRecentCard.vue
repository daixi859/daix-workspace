<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { FileText } from '@lucide/vue'
import { entities } from '@workbench/shell/data/entities'
import UiCard from '@workbench/shell/ui/UiCard.vue'
import UiListRow from '@workbench/shell/ui/UiListRow.vue'
import { formatDateTime } from '@workbench/contracts/date'
import { revealDoc } from '../state'

const router = useRouter()

const recentDocs = computed(() =>
  entities.documents.value
    .filter((doc) => doc.kind === 'doc')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8),
)
</script>

<template>
  <UiCard
    title="最近更新"
    :hint="recentDocs.length + ' 篇文档'"
    :icon="FileText"
    action-label="前往文档"
    @action="router.push('/docs')"
  >
    <ul class="rd">
      <li v-for="doc in recentDocs" :key="doc.id">
        <UiListRow @click="revealDoc(doc.id)">
          <template #prefix><FileText class="rd__icon" aria-hidden="true" /></template>
          {{ doc.title }}
          <template #trailing>
            <span class="rd__time">{{ formatDateTime(doc.updatedAt) }}</span>
          </template>
        </UiListRow>
      </li>
      <li v-if="recentDocs.length === 0" class="rd__empty">还没有更新过的文档</li>
    </ul>
  </UiCard>
</template>

<style>
.rd {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin: 0;
  padding: 0;
  list-style: none;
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