<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { toIsoDay } from '@workbench/contracts/date'
import UiDialog from '@workbench/shell/ui/UiDialog.vue'
import type { HoursPeriod, OvertimeDay, OvertimeStatus, OvertimeSummary } from '@workbench/contracts/types'

const props = defineProps<{
  open: boolean
  period: HoursPeriod | null
  summary: OvertimeSummary | null
}>()

const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const STATUS_TEXT: Record<OvertimeStatus, string> = {
  ot: '加班',
  rest: '休息日',
  incomplete: '打卡不完整',
  pending: '未到',
  none: '无加班',
  error: '拉取失败',
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

interface CalendarCell {
  iso: string
  label: string
  inPeriod: boolean
  day: OvertimeDay | null
}

const byDate = computed(() => {
  const map = new Map<string, OvertimeDay>()
  for (const day of props.summary?.days ?? []) map.set(day.date, day)
  return map
})

const cells = computed<CalendarCell[]>(() => {
  if (!props.period) return []
  const start = new Date(props.period.startDate + 'T12:00:00')
  const end = new Date(props.period.endDate + 'T12:00:00')
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return []
  const cells: CalendarCell[] = []
  const lead = (start.getDay() + 6) % 7
  for (let i = 0; i < lead; i++) {
    cells.push({ iso: '', label: '', inPeriod: false, day: null })
  }
  for (let day = new Date(start); day <= end; day.setDate(day.getDate() + 1)) {
    const iso = toIsoDay(day)
    cells.push({
      iso,
      label: String(day.getDate()),
      inPeriod: true,
      day: byDate.value.get(iso) ?? null,
    })
  }
  while (cells.length % 7 !== 0) cells.push({ iso: '', label: '', inPeriod: false, day: null })
  return cells
})

const selected = ref('')

watch(
  () => props.open,
  (open) => {
    if (!open) return
    const now = toIsoDay(new Date())
    selected.value = byDate.value.has(now) ? now : ''
  },
)

const selectedDay = computed(() =>
  selected.value ? (byDate.value.get(selected.value) ?? null) : null,
)

function hourText(day: OvertimeDay | null): string {
  if (!day || day.minutes <= 0) return ''
  return Math.round((day.minutes / 60) * 10) / 10 + 'h'
}

function select(cell: CalendarCell): void {
  selected.value = cell.inPeriod && cell.day ? cell.iso : ''
}

const selectedDetail = computed(() => {
  const day = selectedDay.value
  if (!day) return ''
  const clock = day.lastCheckOut ? '，最晚打卡 ' + day.lastCheckOut : ''
  const first = day.firstCheckIn ? '，最早打卡 ' + day.firstCheckIn : ''
  return (
    day.date +
    '（' +
    (day.workday ? '工作日' : '休息日') +
    '）：' +
    STATUS_TEXT[day.status] +
    clock +
    first
  )
})
</script>

<template>
  <UiDialog
    :open="open"
    size="lg"
    title="加班日历"
    :description="period ? period.startDate + ' ~ ' + period.endDate : ''"
    @update:open="emit('update:open', $event)"
  >
    <div class="crm-cal">
      <div class="crm-cal__grid" role="grid" aria-label="加班日历">
        <span
          v-for="(name, i) in WEEKDAYS"
          :key="name"
          class="crm-cal__head"
          :class="{ 'is-weekend': i >= 5 }"
        >
          {{ name }}
        </span>
        <button
          v-for="(cell, index) in cells"
          :key="cell.iso + '-' + index"
          type="button"
          class="crm-cal__day"
          :class="[
            cell.day ? 'is-' + cell.day.status : '',
            { 'is-out': !cell.inPeriod, 'is-selected': cell.inPeriod && cell.iso === selected },
          ]"
          :disabled="!cell.inPeriod || !cell.day"
          @click="select(cell)"
        >
          <span class="crm-cal__num">
            {{ cell.label }}
            <span v-if="cell.day && !cell.day.workday" class="crm-cal__rest">休</span>
          </span>
          <span class="crm-cal__hours">{{ hourText(cell.day) }}</span>
        </button>
      </div>
      <p class="crm-cal__detail" aria-live="polite">
        <template v-if="selectedDay">{{ selectedDetail }}</template>
        <template v-else
          >点击某天查看打卡明细 · 白底为工作日，灰底「休」为休息日，虚线框为打卡不完整</template
        >
      </p>
    </div>
  </UiDialog>
</template>

<style>
.crm-cal {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.crm-cal__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--space-1);
}

.crm-cal__head {
  padding-block: var(--space-2);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  text-align: center;
}

.crm-cal__head.is-weekend {
  color: var(--color-text-secondary);
}

.crm-cal__day {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-height: 56px;
  padding: var(--space-2) var(--space-3);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-raised);
  color: var(--color-text-primary);
  text-align: start;
}

.crm-cal__day:disabled {
  cursor: default;
}

.crm-cal__day.is-out {
  border-color: transparent;
  background: transparent;
}

.crm-cal__day:not(:disabled):not(.is-ot):hover {
  background: var(--color-bg-hover);
}

.crm-cal__day.is-selected {
  outline: var(--hairline) solid var(--accent-ring);
}

.crm-cal__day.is-ot {
  background: var(--accent-soft);
}

.crm-cal__day.is-rest {
  background: var(--color-bg-sunken);
}

.crm-cal__day.is-incomplete,
.crm-cal__day.is-error {
  border-style: dashed;
}

.crm-cal__num {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.crm-cal__rest {
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-bg-hover);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.crm-cal__day.is-ot .crm-cal__num {
  color: var(--accent-text);
}

.crm-cal__day.is-rest .crm-cal__num {
  color: var(--color-text-tertiary);
}

.crm-cal__hours {
  min-height: 1.2em;
  font-size: var(--text-md);
  font-weight: var(--weight-medium);
  font-variant-numeric: tabular-nums;
}

.crm-cal__detail {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}
</style>
