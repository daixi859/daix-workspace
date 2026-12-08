<script setup lang="ts">
import { computed } from 'vue'
import { entities, me } from '@renderer/data/entities'

const props = defineProps<{ scope: 'all' | 'mine' }>()

const counts = computed(() => {
  const mine = props.scope === 'mine' ? (me.value?.id ?? null) : null
  const list = entities.tasks.value.filter((task) => mine === null || task.assigneeId === mine)
  return {
    todo: list.filter((task) => task.status === 'todo').length,
    doing: list.filter((task) => task.status === 'doing').length,
    done: list.filter((task) => task.status === 'done').length,
  }
})

const total = computed(() => counts.value.todo + counts.value.doing + counts.value.done)

const RADIUS = 40
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const segments = computed(() => {
  const parts = [
    { key: 'done', label: '已完成', value: counts.value.done, color: 'var(--color-success)' },
    { key: 'doing', label: '进行中', value: counts.value.doing, color: 'var(--color-info)' },
    { key: 'todo', label: '待办', value: counts.value.todo, color: 'var(--color-border-strong)' },
  ]
  const sum = Math.max(1, total.value)
  let offset = 0
  return parts.map((part) => {
    const length = (part.value / sum) * CIRCUMFERENCE
    const segment = {
      ...part,
      percent: Math.round((part.value / sum) * 100),
      dash: length + ' ' + (CIRCUMFERENCE - length),
      offset: -offset,
    }
    offset += length
    return segment
  })
})
</script>

<template>
  <div class="donut">
    <div class="donut__chart">
      <svg viewBox="0 0 100 100" role="img" :aria-label="'共 ' + total + ' 条任务'">
        <circle class="donut__track" cx="50" cy="50" :r="RADIUS" />
        <circle
          v-for="segment in segments"
          :key="segment.key"
          class="donut__segment"
          cx="50"
          cy="50"
          :r="RADIUS"
          :stroke="segment.color"
          :stroke-dasharray="segment.dash"
          :stroke-dashoffset="segment.offset"
        />
      </svg>
      <div class="donut__center">
        <span class="donut__value">{{ total }}</span>
        <span class="donut__label">任务</span>
      </div>
    </div>

    <ul class="donut__legend">
      <li v-for="segment in segments" :key="segment.key" class="donut__legend-item">
        <span class="donut__dot" :style="{ background: segment.color }" aria-hidden="true"></span>
        <span class="donut__legend-label">{{ segment.label }}</span>
        <span class="donut__legend-value">{{ segment.value }}</span>
        <span class="donut__legend-percent">{{ segment.percent }}%</span>
      </li>
    </ul>
  </div>
</template>

<style>
.donut {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-5);
}

.donut__chart {
  position: relative;
  width: 132px;
  height: 132px;
}

.donut__chart svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.donut__track {
  fill: none;
  stroke: var(--color-border-subtle);
  stroke-width: 10;
}

.donut__segment {
  fill: none;
  stroke-width: 10;
  stroke-linecap: butt;
  transition: stroke-dasharray var(--duration-base) var(--ease-out);
}

.donut__center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
}

.donut__value {
  font-size: var(--text-2xl);
  font-variant-numeric: tabular-nums;
  font-weight: var(--weight-semibold);
  line-height: 1.1;
}

.donut__label {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.donut__legend {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
}

.donut__legend-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-sm);
}

.donut__dot {
  width: 7px;
  height: 7px;
  border-radius: var(--radius-full);
}

.donut__legend-label {
  flex: 1;
  color: var(--color-text-secondary);
}

.donut__legend-value {
  font-variant-numeric: tabular-nums;
}

.donut__legend-percent {
  width: 40px;
  color: var(--color-text-tertiary);
  font-variant-numeric: tabular-nums;
  text-align: end;
}
</style>
