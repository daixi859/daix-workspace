<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { endOfWeek } from '@workbench/contracts/date'
import { toast } from '@workbench/shell/shell/state'
import { shortDay } from '@workbench/contracts/date'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiDialog from '@workbench/shell/ui/UiDialog.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiSelect from '@workbench/shell/ui/UiSelect.vue'
import UiSkeleton from '@workbench/shell/ui/UiSkeleton.vue'
import UiTable from '@workbench/shell/ui/UiTable.vue'
import type { UiTableColumn } from '@workbench/shell/ui/types'
import { hoursLocked, hoursProgress, type HoursProgress } from '../hours'
import { weekOptions } from '@workbench/module-crm/renderer/period'
import {
  completeTask,
  loadUnsubmittedBetween,
  loadWeekHours,
  submitFillHours,
  submitWorkHours,
  tasks as iterationTasks,
} from '../state'
import { PLAN_TASK_OTYPE, type UnsubmittedInfo, type WeekHoursInfo, type WorkHourTask } from '@workbench/contracts/types'

const emit = defineEmits<{ close: [] }>()

const open = ref(true)
const WEEK_OPTIONS = weekOptions(8)
const weekStart = ref(WEEK_OPTIONS[0]?.value ?? '')

const info = shallowRef<WeekHoursInfo | null>(null)
/** 本周区间内已登记还没送审的工时记录。 */
const unsubmittedInfo = shallowRef<UnsubmittedInfo | null>(null)
const loading = ref(false)
const saving = ref(false)
const flowSubmitting = ref(false)
/** 正在标记完成的任务 oid。 */
const completingOid = ref('')
const error = ref('')
const hours = ref<Record<string, string>>({})

const weekEnd = computed(() => endOfWeek(weekStart.value || info.value?.startDay || ''))

/** 批量表的列声明：数字列钉死宽度，单元格内容走下面的插槽 */
const batchColumns: UiTableColumn[] = [
  { key: 'name', label: '工作内容', cellClass: 'crm-batch__name' },
  { key: 'estimate', label: '预估', width: '72px', headerClass: 'crm-batch__num', cellClass: 'crm-batch__num' },
  { key: 'filled', label: '已填工时', width: '72px', headerClass: 'crm-batch__num', cellClass: 'crm-batch__num' },
  { key: 'remaining', label: '剩余', width: '72px', headerClass: 'crm-batch__num', cellClass: 'crm-batch__num' },
  { key: 'input', label: '本次登记', width: '212px' },
  { key: 'done', label: '完成', width: '64px', cellClass: 'crm-batch__done' },
]

type BatchRow = { row: WorkHourTask; done: boolean; otype: string } & HoursProgress

/** 登记单行的完成标记：接口值域不稳定，英文枚举与中文 displayName 都认。 */
function isLineDone(taskState: string): boolean {
  const value = taskState.trim().toLowerCase()
  return value === 'completed' || value === '已完成'
}

const rows = computed<BatchRow[]>(() => {
  const iterByOid = new Map(iterationTasks.value.map((task) => [task.oid, task]))
  return (info.value?.tasks ?? []).map((row) => {
    const task = iterByOid.get(row.oid) ?? null
    return {
      row,
      // 本周行自带状态优先；没带时回退迭代任务行的完成标记
      done: isLineDone(row.taskState) || (task?.done ?? false),
      otype: task?.otype ?? PLAN_TASK_OTYPE,
      ...hoursProgress(row, task),
    }
  })
})

/** 计划起止都没设置的任务不能标记完成（与站内一致，完成前要先有计划时间）。 */
function hasPlanTime(r: BatchRow): boolean {
  return Boolean(r.row.scheduleStartDate || r.row.scheduleFinishDate)
}

// 只有改动过的行才提交：值仍等于本周行值的行不重复写
// 已送审/已审定的行不提交（站内对这两种禁编）
const pending = computed(() =>
  rows.value.filter((r) => {
    const raw = hours.value[r.row.oid]
    if (raw === undefined || raw === '') return false
    if (hoursLocked(r.row)) return false
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 && value !== r.rowValue
  }),
)
const pendingCount = computed(() => pending.value.length)
const pendingTotal = computed(() => {
  const total = pending.value.reduce((sum, r) => sum + Number(hours.value[r.row.oid]), 0)
  return Math.round(total * 10) / 10
})

async function load(): Promise<void> {
  if (!weekStart.value) return
  loading.value = true
  error.value = ''
  const endDay = endOfWeek(weekStart.value)
  const [result, unsubmitted] = await Promise.all([
    loadWeekHours(weekStart.value, endDay),
    loadUnsubmittedBetween(weekStart.value, endDay),
  ])
  if (result.ok) {
    info.value = result.data ?? null
    // 预填本周行值：编辑的是行值本身，提交时替换（与周登记单一致）
    const next: Record<string, string> = {}
    for (const task of info.value?.tasks ?? []) {
      next[task.oid] = task.registerHour > 0 ? String(task.registerHour) : ''
    }
    hours.value = next
  } else {
    error.value = result.message ?? '填报状态加载失败'
  }
  unsubmittedInfo.value = unsubmitted
  loading.value = false
}

onMounted(() => {
  void load()
})

watch(weekStart, () => {
  hours.value = {}
  void load()
})

function fillRow(r: BatchRow): void {
  if (r.target > 0) hours.value[r.row.oid] = String(r.target)
}

// 填的是该任务本周应登记的总额（预估扣掉历史已提交），不是「还差多少」
// 已送审/已审定的行保持原值，不参与提交
function fillAll(): void {
  const next: Record<string, string> = {}
  for (const r of rows.value) next[r.row.oid] = String(hoursLocked(r.row) ? r.rowValue : r.target)
  hours.value = next
}

// 清空 = 恢复成已登记的原始值，便于重来
function clearAll(): void {
  const next: Record<string, string> = {}
  for (const r of rows.value) next[r.row.oid] = r.rowValue > 0 ? String(r.rowValue) : ''
  hours.value = next
}

function close(): void {
  open.value = false
  emit('close')
}

function onOpenChange(next: boolean): void {
  open.value = next
  if (!next) emit('close')
}

async function submit(): Promise<void> {
  const items = pending.value.map((r) => ({
    taskId: r.row.oid,
    hours: Number(hours.value[r.row.oid]),
    complete: false,
  }))
  if (!items.length) {
    error.value = '没有要登记的工时'
    return
  }
  saving.value = true
  error.value = ''
  try {
    const result = await submitFillHours({
      startDay: weekStart.value,
      endDay: weekEnd.value,
      items,
      fallbackTasks: iterationTasks.value,
    })
    if (!result.ok) {
      error.value = result.message ?? '提交失败'
      return
    }
    const resItems = result.data?.items ?? []
    const failed = resItems.filter((item) => item.status === 'failed')
    const skipped = resItems.filter((item) => item.status === 'skipped')
    const okCount = resItems.length - failed.length - skipped.length
    const parts: string[] = [okCount + ' 项已登记，共 ' + pendingTotal.value + ' h']
    if (skipped.length > 0) parts.push(skipped.length + ' 项无法登记')
    if (failed.length > 0) parts.push(failed.length + ' 项标记完成失败')
    toast(parts.join('；'), failed.length > 0 ? 'danger' : 'success')
    hours.value = {}
    void load()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
  }
}

/** 提交送审：把本周已登记的工时记录批量发起审批流程。 */
async function submitFlow(): Promise<void> {
  const oids = unsubmittedInfo.value?.oids ?? []
  if (!oids.length) return
  flowSubmitting.value = true
  error.value = ''
  const result = await submitWorkHours(oids)
  flowSubmitting.value = false
  if (!result.ok) {
    error.value = result.message ?? '提交送审失败'
    return
  }
  toast((result.data ?? oids.length) + ' 条工时记录已提交', 'success')
  unsubmittedInfo.value = await loadUnsubmittedBetween(weekStart.value, endOfWeek(weekStart.value))
}

/** 行内标记任务完成；完成后重拉本周行（状态会变）。 */
async function completeRow(r: BatchRow): Promise<void> {
  completingOid.value = r.row.oid
  error.value = ''
  const result = await completeTask({ oid: r.row.oid, otype: r.otype })
  completingOid.value = ''
  if (!result.ok) {
    error.value = result.message ?? '标记完成失败'
    return
  }
  toast('「' + (r.row.name || r.row.number) + '」已标记完成', 'success')
  void load()
}
</script>

<template>
  <UiDialog
    :open="open"
    size="lg"
    title="批量填工时"
    :description="weekStart ? '本周 ' + shortDay(weekStart) + ' ~ ' + shortDay(weekEnd) : ''"
    @update:open="onOpenChange"
  >
    <div class="crm-batch">
      <div class="crm-batch__bar">
        <span class="crm-batch__label">工作时间</span>
        <UiSelect v-model="weekStart" :options="WEEK_OPTIONS" label="选择工时周" size="sm" />
        <span class="crm-batch__spring"></span>
        <span v-if="unsubmittedInfo" class="crm-batch__unsubmitted" aria-live="polite">
          未提交登记 {{ unsubmittedInfo.count }} 条
        </span>
        <UiButton
          v-if="unsubmittedInfo !== null && unsubmittedInfo.count > 0"
          size="sm"
          :loading="flowSubmitting"
          label="把已登记的工时批量提交送审"
          @click="submitFlow"
        >
          送审
        </UiButton>
        <span class="crm-batch__sep" aria-hidden="true"></span>
        <UiButton size="sm" :disabled="loading || rows.length === 0" @click="fillAll">
          一键填入预估
        </UiButton>
        <UiButton size="sm" :disabled="loading || rows.length === 0" @click="clearAll"
          >清空</UiButton
        >
      </div>

      <UiTable class="crm-batch__table" :columns="batchColumns" :data="rows" :loading="loading" copyable>
        <template #empty>
          <div class="crm-batch__hint">
            本周调度里没有任务；需要时可以从任务行的「填工时」单独登记。
          </div>
        </template>
        <!-- 骨架行自定义：名称双条、登记列画输入框形状，其余列短条 -->
        <template #skeleton="{ index, column }">
          <template v-if="column.key === 'name'">
            <UiSkeleton :width="48 + (index % 3) * 14 + '%'" />
            <UiSkeleton class="crm-batch__sk-sub" width="36%" height="0.8em" />
          </template>
          <div v-else-if="column.key === 'input'" class="crm-batch__cell">
            <UiSkeleton width="112px" height="var(--input-h)" />
            <UiSkeleton width="50px" height="var(--button-h-sm)" />
          </div>
          <UiSkeleton
            v-else-if="column.key === 'done'"
            width="40px"
            height="var(--button-h-sm)"
          />
          <UiSkeleton v-else width="34px" />
        </template>
        <template #cell-name="{ row }">
          <span class="crm-batch__title">{{ row.row.number || row.row.parentName }}</span>
          <span class="crm-batch__sub">{{ row.row.name }}</span>
        </template>
        <template #cell-estimate="{ row }">{{ row.estimate }} h</template>
        <template #cell-filled="{ row }">{{ row.filled }} h</template>
        <template #cell-remaining="{ row }">{{ row.remaining }} h</template>
        <template #cell-input="{ row }">
          <div class="crm-batch__cell">
            <UiInput
              v-model="hours[row.row.oid]"
              label="本次登记小时数"
              placeholder="0"
              :disabled="hoursLocked(row.row)"
            />
            <span class="crm-batch__unit">h</span>
            <UiButton
              size="sm"
              :disabled="row.target <= 0 || hoursLocked(row.row)"
              @click="fillRow(row)"
              >填预估</UiButton
            >
          </div>
        </template>
        <template #cell-done="{ row }">
          <UiButton
            v-if="!row.done"
            size="sm"
            variant="ghost"
            :loading="completingOid === row.row.oid"
            :disabled="!hasPlanTime(row)"
            :title="hasPlanTime(row) ? '' : '未设置计划时间，不能标记完成'"
            label="标记任务完成"
            @click="completeRow(row)"
          >
            完成
          </UiButton>
          <span v-else class="crm-batch__done-mark" aria-label="已完成">—</span>
        </template>
      </UiTable>
      <p v-if="error" class="crm-batch__error" aria-live="polite">{{ error }}</p>
    </div>
    <template #footer>
      <span class="crm-batch__summary" aria-live="polite">
        本次将登记 {{ pendingCount }} 项，共 {{ pendingTotal }} h
      </span>
      <UiButton @click="close">取消</UiButton>
      <UiButton
        variant="primary"
        :loading="saving"
        :disabled="loading || pendingCount === 0"
        @click="submit"
      >
        提交登记
      </UiButton>
    </template>
  </UiDialog>
</template>

<style>
.crm-batch {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.crm-batch__bar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.crm-batch__label {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.crm-batch__spring {
  flex: 1;
}

.crm-batch__table {
  table-layout: fixed;
  /* 数字列多、单元格内容密，用紧凑排印；表头带底色与正文区分 */
  --table-font: var(--text-sm);
  --table-head-bg: var(--color-bg-sunken);
  /* 弹窗底色吃掉了 subtle 一档的行分隔线，加一档才看得清行界 */
  --table-border: var(--color-border-default);
}

.crm-batch__unsubmitted {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.crm-batch__sep {
  width: var(--hairline);
  height: 18px;
  background: var(--color-border-default);
}

.crm-batch__done {
  white-space: nowrap;
}

.crm-batch__done-mark {
  color: var(--color-text-tertiary);
}

.crm-batch__name {
  min-width: 0;
}

/* 骨架行的名称列：主条与副条之间的间距沿用真实行 */
.crm-batch__sk-sub {
  margin-block-start: var(--space-2);
}

.crm-batch__title {
  display: block;
  overflow: hidden;
  color: var(--color-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.crm-batch__sub {
  display: block;
  overflow: hidden;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.crm-batch__num {
  white-space: nowrap;
  text-align: start;
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

/* 注意：td 不能用 display:flex，否则 fixed 布局下这一列会脱离列宽计算，压到相邻列 */
.crm-batch__cell {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.crm-batch__cell .ui-input {
  flex: none;
  width: 96px;
}

.crm-batch__unit {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.crm-batch__hint {
  padding-block: var(--space-6);
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}

.crm-batch__error {
  color: var(--color-danger);
  font-size: var(--text-sm);
}

.crm-batch__summary {
  margin-inline-end: auto;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
</style>
