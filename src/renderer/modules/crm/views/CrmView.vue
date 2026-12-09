<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { CalendarDays, ClipboardCheck, RefreshCw } from '@lucide/vue'
import { shortDay } from '@renderer/lib/date'
import UiButton from '@renderer/ui/UiButton.vue'
import UiSelect from '@renderer/ui/UiSelect.vue'
import CrmBatchFillDialog from '../components/CrmBatchFillDialog.vue'
import CrmCalendarDialog from '../components/CrmCalendarDialog.vue'
import CrmFillHoursDialog from '../components/CrmFillHoursDialog.vue'
import {
  HOURS_OPTIONS,
  ITERATION_OPTIONS,
  hours,
  hoursAnchor,
  iteration,
  iterationAnchor,
  loadOvertime,
  loadTasks,
  loadUnsubmitted,
  needsSetup,
  overtime,
  overtimeError,
  overtimeLoading,
  overtimeTotalHour,
  refreshAll,
  tasks,
  tasksError,
  tasksLoading,
  unsubmitted,
} from '../state'
import type { CrmTask } from '@shared/types'

const calendarOpen = ref(false)
const batchOpen = ref(false)
// 浅层 ref：深层代理的 task 无法通过 IPC 克隆
const fillTask = shallowRef<CrmTask | null>(null)

const iterationLabel = computed(
  () => shortDay(iteration.value.startTime) + ' ~ ' + shortDay(iteration.value.endTime),
)
const hoursLabel = computed(
  () => shortDay(hours.value.startDate) + ' ~ ' + shortDay(hours.value.endDate),
)
const overtimeTotal = computed(() =>
  overtimeTotalHour.value === null ? '—' : overtimeTotalHour.value + ' h',
)
// 差值 = 工作日 × 1h − 已加班；正数差、负数多
const overtimeBalance = computed(() => {
  const summary = overtime.value
  if (!summary) return ''
  const gapHours = Math.round((Math.abs(summary.remainingMinutes) / 60) * 10) / 10
  if (gapHours === 0) return '刚好'
  return (summary.remainingMinutes > 0 ? '差 ' : '多 ') + gapHours + ' h'
})

watch(iterationAnchor, () => {
  void loadTasks()
})
watch(hoursAnchor, () => {
  void loadOvertime()
  void loadUnsubmitted()
})

onMounted(() => {
  void refreshAll()
})

function progress(task: CrmTask): number {
  if (task.estimatehour > 0) {
    return Math.min(100, Math.round((task.actualhour / task.estimatehour) * 100))
  }
  return task.actualhour > 0 ? 100 : 0
}
</script>

<template>
  <div class="module crm">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">CRM</h1>
      <div class="crm-toolbar">
        <span class="crm-toolbar__label">迭代周期</span>
        <UiSelect
          v-model="iterationAnchor"
          :options="ITERATION_OPTIONS"
          label="选择迭代周期"
          size="sm"
        />
        <span class="crm-toolbar__sep" aria-hidden="true"></span>
        <span class="crm-toolbar__label">工时月账期</span>
        <UiSelect v-model="hoursAnchor" :options="HOURS_OPTIONS" label="选择工时月账期" size="sm" />
        <UiButton
          :icon="ClipboardCheck"
          size="sm"
          label="批量填写本周工时"
          @click="batchOpen = true"
        >
          批量填工时
        </UiButton>
        <UiButton :icon="CalendarDays" size="sm" label="打开加班日历" @click="calendarOpen = true">
          日历
        </UiButton>
        <UiButton
          :icon="RefreshCw"
          size="sm"
          :disabled="tasksLoading || overtimeLoading"
          label="刷新"
          @click="refreshAll"
        >
          刷新
        </UiButton>
      </div>
    </div>

    <div class="module__body crm__body">
      <div v-if="needsSetup" class="crm-notice">
        还没有配置 CRM 账号，任务与工时都不可用。
        <RouterLink class="crm-notice__link" to="/settings/crm">去设置</RouterLink>
      </div>

      <div class="crm-stats">
        <div class="crm-stat">
          <span class="crm-stat__label">加班合计</span>
          <span class="crm-stat__value">
            {{ overtimeTotal }}
            <span v-if="overtimeBalance" class="crm-stat__badge">{{ overtimeBalance }}</span>
          </span>
          <span class="crm-stat__hint">{{ overtimeError || hoursLabel }}</span>
        </div>
        <div class="crm-stat">
          <span class="crm-stat__label">未提交登记</span>
          <span class="crm-stat__value">{{
            unsubmitted === null ? '—' : unsubmitted + ' 条'
          }}</span>
          <span class="crm-stat__hint">按工时月账期统计</span>
        </div>
        <div class="crm-stat">
          <span class="crm-stat__label">迭代任务</span>
          <span class="crm-stat__value">{{ tasks.length }}</span>
          <span class="crm-stat__hint">{{ iterationLabel }}</span>
        </div>
      </div>

      <table v-if="tasks.length > 0" class="crm-table">
        <thead>
          <tr>
            <th>编号</th>
            <th>标题</th>
            <th>状态</th>
            <th>计划工期</th>
            <th>工时</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="task in tasks" :key="task.oid" :class="{ 'is-done': task.done }">
            <td class="crm-table__no">{{ task.objectNumber || '（无编号）' }}</td>
            <td class="crm-table__name">{{ task.name }}</td>
            <td>
              <span
                class="crm-status"
                :class="{ 'is-done': task.done, 'is-current': task.current && !task.done }"
              >
                {{ task.lifecycle }}
              </span>
            </td>
            <td class="crm-table__dates">
              <template v-if="task.planStart || task.planEnd">
                {{ shortDay(task.planStart) }} ~ {{ shortDay(task.planEnd) }}
              </template>
            </td>
            <td class="crm-table__hours">
              <span class="crm-hours-num">{{ task.actualhour }} / {{ task.estimatehour }} h</span>
              <span class="crm-progress" aria-hidden="true">
                <span class="crm-progress__bar" :style="{ width: progress(task) + '%' }"></span>
              </span>
            </td>
            <td class="crm-table__actions">
              <UiButton size="sm" :disabled="task.done" @click="fillTask = task">填工时</UiButton>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-else-if="tasksLoading" class="crm-empty">正在加载任务…</div>
      <div v-else-if="tasksError" class="crm-notice">{{ tasksError }}</div>
      <div v-else class="crm-empty">迭代周期内没有任务</div>
    </div>

    <CrmCalendarDialog v-model:open="calendarOpen" :period="hours" :summary="overtime" />
    <CrmBatchFillDialog v-if="batchOpen" @close="batchOpen = false" />
    <CrmFillHoursDialog v-if="fillTask" :task="fillTask" @close="fillTask = null" />
  </div>
</template>

<style>
.crm .module__toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-6);
}

.crm-toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-inline-start: auto;
}

.crm-toolbar__label {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.crm-toolbar__sep {
  width: var(--hairline);
  height: 18px;
  background: var(--color-border-subtle);
}

.crm__body {
  padding: var(--page-pad);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  overflow: auto;
}

.crm-notice {
  padding: var(--space-4) var(--space-5);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.crm-notice__link {
  color: var(--accent-text);
}

.crm-stats {
  display: flex;
  gap: var(--space-5);
  flex-wrap: wrap;
}

.crm-stat {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 150px;
  padding: var(--space-4) var(--space-5);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  background: var(--color-bg-raised);
}

.crm-stat__label {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.crm-stat__value {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}

.crm-stat__badge {
  display: inline-block;
  padding: var(--space-1) var(--space-3);
  margin-inline-start: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: var(--weight-normal);
  vertical-align: 1px;
}

.crm-stat__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.crm-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-md);
}

.crm-table th {
  padding: var(--space-3) var(--space-4);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  text-align: start;
  white-space: nowrap;
}

.crm-table td {
  padding: var(--space-3) var(--space-4);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  vertical-align: middle;
}

.crm-table tr.is-done .crm-table__name,
.crm-table tr.is-done .crm-table__no {
  color: var(--color-text-tertiary);
}

.crm-table__no {
  white-space: nowrap;
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.crm-table__name {
  min-width: 0;
}

.crm-status {
  display: inline-flex;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.crm-status.is-done {
  color: var(--color-text-tertiary);
}

.crm-status.is-current {
  background: var(--accent-soft);
  color: var(--accent-text);
}

.crm-table__dates {
  white-space: nowrap;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.crm-table__hours {
  white-space: nowrap;
}

.crm-hours-num {
  display: block;
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.crm-progress {
  display: block;
  width: 120px;
  height: 4px;
  margin-block-start: var(--space-2);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  overflow: hidden;
}

.crm-progress__bar {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-solid);
}

.crm-table__actions {
  text-align: end;
}

.crm-empty {
  padding-block: var(--space-7);
  text-align: center;
  color: var(--color-text-tertiary);
}
</style>
