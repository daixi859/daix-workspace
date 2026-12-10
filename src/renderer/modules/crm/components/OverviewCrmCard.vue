<script setup lang="ts">
import { computed, onMounted } from 'vue'
import UiCard from '@renderer/ui/UiCard.vue'
import {
  loadSessionInfo,
  needsSetup,
  overtime,
  refreshAll,
  tasks,
  unfinishedTaskCount,
  unsubmitted,
} from '../state'

// 概览页也可能先于 CRM 页挂载；只在还没数据时拉一次，从 CRM 页回来不重复
const loaded = computed(
  () => tasks.value.length > 0 || overtime.value !== null || unsubmitted.value !== null,
)
onMounted(() => {
  if (loaded.value) return
  void refreshAll()
  void loadSessionInfo()
})

// 需要的加班数 = 工作日 × 1h = 已加班 + 差值（remaining 可为负）
const overtimeNeedHour = computed<string | null>(() => {
  const summary = overtime.value
  if (!summary) return null
  return String(Math.round(((summary.totalMinutes + summary.remainingMinutes) / 60) * 10) / 10)
})

const rows = computed(() => [
  { label: '迭代任务', value: String(tasks.value.length), danger: false },
  { label: '未完成', value: String(unfinishedTaskCount.value), danger: unfinishedTaskCount.value > 0 },
  {
    label: '加班',
    value:
      overtime.value === null
        ? '—'
        : Math.round((overtime.value.totalMinutes / 60) * 10) / 10 + ' / ' + overtimeNeedHour.value + ' h',
    danger: false,
  },
  {
    label: '未提交登记',
    value: unsubmitted.value === null ? '—' : String(unsubmitted.value),
    danger: (unsubmitted.value ?? 0) > 0,
  },
])
</script>

<template>
  <UiCard title="CRM" hint="迭代任务与工时" :loading="!needsSetup && !loaded">
    <p v-if="needsSetup" class="ov-crm__empty">还没有配置 CRM 账号</p>
    <ul v-else class="ui-card__kv">
      <li v-for="row in rows" :key="row.label">
        <span class="ui-card__kv-label">{{ row.label }}</span>
        <span class="ui-card__kv-value" :class="{ 'is-danger': row.danger }">{{ row.value }}</span>
      </li>
    </ul>
  </UiCard>
</template>

<style>
.ov-crm__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>