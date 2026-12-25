<script setup lang="ts">
import { computed } from 'vue'
import { Tag as TagIcon } from '@lucide/vue'
import { entities } from '@workbench/shell/data/entities'
import UiCard from '@workbench/shell/ui/UiCard.vue'
import UiTag from '@workbench/shell/ui/UiTag.vue'

const tagStats = computed(() =>
  entities.tags.value
    .map((tag) => ({
      tag,
      count: entities.documents.value.filter((doc) => doc.tagIds.includes(tag.id)).length,
    }))
    .sort((a, b) => b.count - a.count),
)
</script>

<template>
  <UiCard title="标签" :hint="tagStats.length + ' 个'" :icon="TagIcon">
    <ul class="ui-card__kv">
      <li v-for="item in tagStats" :key="item.tag.id">
        <UiTag :color="item.tag.color">{{ item.tag.name }}</UiTag>
        <span class="ui-card__kv-value ov-tags__count">{{ item.count }} 篇</span>
      </li>
      <li v-if="tagStats.length === 0" class="ov-tags__empty">还没有标签</li>
    </ul>
  </UiCard>
</template>

<style>
/* 计数比标题行的默认文字淡一档 */
.ov-tags__count {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.ov-tags__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>