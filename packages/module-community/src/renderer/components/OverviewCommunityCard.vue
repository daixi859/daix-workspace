<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import UiCard from '@workbench/shell/ui/UiCard.vue'
import { formatCount, postRange } from '../format'
import { initCommunity, stats } from '../state'

// 统计来自本地归档；没初始化过就先初始化（幂等），首次加载期间出骨架
const loaded = ref(false)
onMounted(() => {
  void initCommunity().finally(() => {
    loaded.value = true
  })
})

const rows = computed(() => [
  { label: '动态', value: formatCount(stats.value.posts) },
  { label: '评论', value: formatCount(stats.value.comments) },
  { label: '最近动态', value: postRange(stats.value.firstPostAt, stats.value.lastPostAt) ?? '—' },
])
</script>

<template>
  <UiCard title="里海的朋友们" hint="本地归档" :loading="!loaded">
    <ul class="ui-card__kv">
      <li v-for="row in rows" :key="row.label">
        <span class="ui-card__kv-label">{{ row.label }}</span>
        <span class="ui-card__kv-value">{{ row.value }}</span>
      </li>
    </ul>
  </UiCard>
</template>