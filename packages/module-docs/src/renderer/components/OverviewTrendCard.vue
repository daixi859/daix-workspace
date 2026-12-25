<script setup lang="ts">
import { computed, ref } from 'vue'
import { docsUpdatedPerDay, recentDays } from '@workbench/module-docs/renderer/selectors'
import { useElementSize } from '@workbench/shell/composables/useElementSize'
import { formatDay } from '@workbench/contracts/date'
import UiCard from '@workbench/shell/ui/UiCard.vue'

const days = computed(() => recentDays(14))
const values = computed(() => docsUpdatedPerDay(days.value))
const updatedTotal = computed(() => values.value.reduce((sum, value) => sum + value, 0))

const wrap = ref<HTMLElement | null>(null)
const size = useElementSize(wrap)

const PAD = { left: 30, right: 10, top: 12, bottom: 24 }
const HEIGHT = 168

const innerWidth = computed(() => Math.max(120, size.value.width - PAD.left - PAD.right))
const innerHeight = HEIGHT - PAD.top - PAD.bottom
const max = computed(() => Math.max(4, ...values.value))
const stepX = computed(() =>
  values.value.length > 1 ? innerWidth.value / (values.value.length - 1) : 0,
)

const points = computed(() =>
  values.value.map((value, index) => ({
    x: PAD.left + stepX.value * index,
    y: PAD.top + innerHeight * (1 - value / max.value),
    value,
    day: days.value[index] ?? '',
  })),
)

const linePath = computed(() =>
  points.value
    .map(
      (point, index) => (index === 0 ? 'M' : 'L') + point.x.toFixed(1) + ' ' + point.y.toFixed(1),
    )
    .join(' '),
)

const areaPath = computed(() => {
  const base = PAD.top + innerHeight
  const first = points.value[0]
  const last = points.value[points.value.length - 1]
  if (!first || !last) return ''
  return (
    linePath.value +
    ' L' +
    last.x.toFixed(1) +
    ' ' +
    base +
    ' L' +
    first.x.toFixed(1) +
    ' ' +
    base +
    ' Z'
  )
})

const gridLines = computed(() =>
  [0, 0.5, 1].map((ratio) => ({
    y: PAD.top + innerHeight * (1 - ratio),
    label: String(Math.round(max.value * ratio)),
  })),
)

const xLabels = computed(() =>
  days.value
    .map((day, index) => ({ day, index }))
    .filter(({ index }) => index % 4 === 0 || index === days.value.length - 1)
    .map(({ day, index }) => ({
      x: PAD.left + stepX.value * index,
      text: formatDay(day) === '今天' ? '今天' : day.slice(5),
    })),
)

const hoverIndex = ref<number | null>(null)
const hovered = computed(() =>
  hoverIndex.value === null ? null : (points.value[hoverIndex.value] ?? null),
)

function onPointerMove(event: PointerEvent): void {
  const element = wrap.value
  if (!element || stepX.value === 0) return
  const rect = element.getBoundingClientRect()
  const index = Math.round((event.clientX - rect.left - PAD.left) / stepX.value)
  hoverIndex.value = Math.min(values.value.length - 1, Math.max(0, index))
}
</script>

<template>
  <UiCard title="文档更新趋势" :hint="'近 14 天更新 ' + updatedTotal + ' 篇'">
    <div ref="wrap" class="trend">
      <svg
        :width="Math.max(120, size.width)"
        :height="HEIGHT"
        role="img"
        aria-label="近 14 天每天的文档更新数"
        @pointermove="onPointerMove"
        @pointerleave="hoverIndex = null"
      >
        <g class="trend__grid">
          <g v-for="line in gridLines" :key="line.label">
            <line :x1="PAD.left" :x2="PAD.left + innerWidth" :y1="line.y" :y2="line.y" />
            <text :x="PAD.left - 6" :y="line.y + 3.5" text-anchor="end">{{ line.label }}</text>
          </g>
        </g>

        <path class="trend__area" :d="areaPath" />
        <path class="trend__line" :d="linePath" />

        <g class="trend__x">
          <text
            v-for="label in xLabels"
            :key="label.text + label.x"
            :x="label.x"
            :y="HEIGHT - 6"
            text-anchor="middle"
          >
            {{ label.text }}
          </text>
        </g>

        <circle v-if="hovered" class="trend__dot" :cx="hovered.x" :cy="hovered.y" r="3.5" />
      </svg>

      <div
        v-if="hovered"
        class="trend__tip"
        :style="{ left: hovered.x + 'px', top: hovered.y - 10 + 'px' }"
      >
        <span class="trend__tip-day">{{ formatDay(hovered.day) }}</span>
        <span class="trend__tip-value">{{ hovered.value }} 篇更新</span>
      </div>
    </div>
  </UiCard>
</template>

<style>
.trend {
  position: relative;
  width: 100%;
}

.trend svg {
  display: block;
  overflow: visible;
}

.trend__grid line {
  stroke: var(--chart-grid);
  stroke-width: 1;
  stroke-dasharray: 2 4;
}

.trend__grid text {
  fill: var(--chart-axis);
  font-size: 10px;
}

.trend__x text {
  fill: var(--chart-axis);
  font-size: 10px;
}

.trend__line {
  fill: none;
  stroke: var(--chart-1);
  stroke-width: 1.6;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.trend__area {
  fill: color-mix(in oklch, var(--chart-1) 12%, transparent);
}

.trend__dot {
  fill: var(--color-bg-canvas);
  stroke: var(--chart-1);
  stroke-width: 2;
}

.trend__tip {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 3px 7px;
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-sm);
  background: var(--color-bg-overlay);
  box-shadow: var(--menu-shadow);
  pointer-events: none;
  translate: -50% -100%;
  white-space: nowrap;
}

.trend__tip-day {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.trend__tip-value {
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
</style>