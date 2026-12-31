<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { CalendarDays, ClipboardCheck, Copy, RefreshCw } from '@lucide/vue'
import { shortDay } from '@workbench/contracts/date'
import Content from '@workbench/shell/shell/components/Content.vue'
import { toast } from '@workbench/shell/shell/state'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiSelect from '@workbench/shell/ui/UiSelect.vue'
import UiSortArrows from '@workbench/shell/ui/UiSortArrows.vue'
import UiTable from '@workbench/shell/ui/UiTable.vue'
import type { UiTableColumn } from '@workbench/shell/ui/types'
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
  ensureCrmData,
  loadOvertime,
  loadTasks,
  loadUnsubmitted,
  needsSetup,
  overtime,
  overtimeError,
  overtimeLoading,
  overtimeTotalHour,
  refreshAll,
  sortedTasks,
  status,
  taskSort,
  tasks,
  tasksError,
  tasksLoading,
  toggleTaskSort,
  unsubmitted,
} from '../state'
import type { CrmTask } from '@workbench/contracts/types'

const calendarOpen = ref(false)
const batchOpen = ref(false)

/** 任务表的列声明：结构由 UiTable 接管，单元格内容走下面的插槽 */
const taskColumns: UiTableColumn[] = [
  // number 列的表头走插槽（要挂整列复制），sortable 只用来出 th 的 aria-sort
  { key: 'number', label: '编号', sortable: true, cellClass: 'crm-table__no' },
  { key: 'name', label: '标题', cellClass: 'crm-table__name' },
  { key: 'lifecycle', label: '状态' },
  { key: 'planStart', label: '计划工期', sortable: true, cellClass: 'crm-table__dates' },
  { key: 'hours', label: '工时', cellClass: 'crm-table__hours' },
  { key: 'actions', label: '', cellClass: 'crm-table__actions' },
]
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
  // 缓存优先：会话内已有数据就直接用；刷新按钮、切换周期才会重新请求
  void ensureCrmData()
})

function taskRowClass(task: CrmTask): Record<string, boolean> {
  return { 'is-done': task.done }
}

/** UiTable 只发字符串 key，这里收窄到已声明的可排序列 */
function onTaskSort(key: string): void {
  if (key === 'number' || key === 'planStart') toggleTaskSort(key)
}

function progress(task: CrmTask): number {
  if (task.estimatehour > 0) {
    return Math.min(100, Math.round((task.actualhour / task.estimatehour) * 100))
  }
  return task.actualhour > 0 ? 100 : 0
}

/** 复制任务列表：一行「编号 + 空格 + 标题」，无编号的行只复制标题。 */
function copyTasks(): void {
  const lines = tasks.value.map((task) =>
    task.objectNumber ? task.objectNumber + ' ' + task.name : task.name,
  )
  if (lines.length === 0) return
  void navigator.clipboard
    .writeText(lines.join('\n'))
    .then(() => toast('已复制 ' + lines.length + ' 条任务', 'success'))
    .catch(() => toast('复制失败', 'danger'))
}
</script>

<template>
  <Content class="crm" title="CRM" :status="status">
    <template #toolbar>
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
          :loading="tasksLoading || overtimeLoading"
          label="刷新"
          @click="refreshAll"
        >
          刷新
        </UiButton>
      </div>
    </template>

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

      <UiTable
        v-if="!tasksError"
        class="crm-table"
        :columns="taskColumns"
        :data="sortedTasks"
        row-key="oid"
        :loading="tasksLoading"
        :row-class="taskRowClass"
        copyable
        :sort="taskSort.key === 'default' ? null : { key: taskSort.key, order: taskSort.order }"
        @sort="onTaskSort"
      >
        <template #empty><div class="crm-empty">迭代周期内没有任务</div></template>
        <!-- 编号列表头接管：排序按钮之外还要挂整列复制 -->
        <template #header-number="{ column }">
          <button
            type="button"
            class="ui-table__sort"
            title="按编号排序"
            @click="toggleTaskSort('number')"
          >
            {{ column.label }}
            <UiSortArrows :order="taskSort.key === 'number' ? taskSort.order : null" />
          </button>
          <UiIconButton :icon="Copy" size="xs" label="复制编号与标题" @click="copyTasks" />
        </template>
        <template #cell-number="{ row }">{{ row.objectNumber || '（无编号）' }}</template>

        <template #cell-lifecycle="{ row }">
          <span
            class="crm-status"
            :class="{ 'is-done': row.done, 'is-current': row.current && !row.done }"
          >
            {{ row.lifecycle }}
          </span>
        </template>
        <template #cell-planStart="{ row }">
          <template v-if="row.planStart || row.planEnd">
            {{ shortDay(row.planStart) }} ~ {{ shortDay(row.planEnd) }}
          </template>
        </template>
        <template #cell-hours="{ row }">
          <span class="crm-hours-num">{{ row.actualhour }} / {{ row.estimatehour }} h</span>
          <span class="crm-progress" aria-hidden="true">
            <span class="crm-progress__bar" :style="{ width: progress(row) + '%' }"></span>
          </span>
        </template>
        <template #cell-actions="{ row }">
          <!-- 已完成但工时未送审的任务仍可登记；能否修改由弹窗按工时记录状态判断 -->
          <UiButton size="sm" @click="fillTask = row">填工时</UiButton>
        </template>
      </UiTable>
      <div v-else class="crm-notice">{{ tasksError }}</div>
    </div>

    <CrmCalendarDialog v-model:open="calendarOpen" :period="hours" :summary="overtime" />
    <CrmBatchFillDialog v-if="batchOpen" @close="batchOpen = false" />
    <CrmFillHoursDialog v-if="fillTask" :task="fillTask" @close="fillTask = null" />
  </Content>
</template>

<style>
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
