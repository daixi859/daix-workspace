<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { endOfWeek, shortDay, startOfWeek, today } from '@workbench/contracts/date'
import { toast } from '@workbench/shell/shell/state'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiDialog from '@workbench/shell/ui/UiDialog.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiSkeleton from '@workbench/shell/ui/UiSkeleton.vue'
import UiSwitch from '@workbench/shell/ui/UiSwitch.vue'
import { hoursLocked, hoursProgress } from '../hours'
import { loadWeekHours, submitFillHours } from '../state'
import type { CrmTask, WeekHoursInfo } from '@workbench/contracts/types'

const props = defineProps<{ task: CrmTask }>()

const emit = defineEmits<{ close: [] }>()

const open = ref(true)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const info = shallowRef<WeekHoursInfo | null>(null)
const hoursInput = ref('')
const markComplete = ref(false)

const startDay = startOfWeek(today())
const endDay = endOfWeek(today())

const line = computed(() => info.value?.tasks.find((row) => row.oid === props.task.oid) ?? null)
const progress = computed(() => hoursProgress(line.value, props.task))
/** 工时已送审或已审定：只能看，不能改。 */
const locked = computed(() => hoursLocked(line.value))

async function load(): Promise<void> {
  loading.value = true
  error.value = ''
  const result = await loadWeekHours(startDay, endDay)
  if (result.ok) {
    info.value = result.data ?? null
    // 预填本周行值：这里编辑的就是行值本身，提交时整体替换，不在原值上累加
    const current = line.value
    hoursInput.value = current && current.registerHour > 0 ? String(current.registerHour) : ''
  } else {
    error.value = result.message ?? '填报状态加载失败'
  }
  loading.value = false
}

onMounted(() => {
  void load()
})

function fillToEstimate(): void {
  hoursInput.value = String(progress.value.target)
}

function close(): void {
  open.value = false
  emit('close')
}

function onOpenChange(next: boolean): void {
  open.value = next
  if (!next) emit('close')
}

async function save(): Promise<void> {
  if (locked.value) {
    error.value = '该工时已提交审批，不能修改'
    return
  }
  const amount = Number(hoursInput.value)
  if (!Number.isFinite(amount) || amount <= 0) {
    error.value = '请填写大于 0 的小时数'
    return
  }
  saving.value = true
  error.value = ''
  try {
    const result = await submitFillHours({
      startDay,
      endDay,
      items: [{ taskId: props.task.oid, hours: amount, complete: markComplete.value }],
      fallbackTasks: [props.task],
    })
    if (!result.ok) {
      error.value = result.message ?? '提交失败'
      return
    }
    const items = result.data?.items ?? []
    const completed = items.filter((item) => item.status === 'completed')
    const failed = items.filter((item) => item.status === 'failed')
    const parts: string[] = ['已登记 ' + amount + ' h']
    if (completed.length > 0)
      parts.push(completed.map((item) => item.name).join('、') + ' 已标记完成')
    if (failed.length > 0) parts.push('标记完成失败：' + failed.map((item) => item.name).join('、'))
    toast(parts.join('；'), failed.length > 0 ? 'danger' : 'success')
    close()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : String(cause)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UiDialog
    :open="open"
    size="sm"
    title="填写工时"
    :description="
      '本周 ' +
      shortDay(startDay) +
      ' ~ ' +
      shortDay(endDay) +
      (task.objectNumber ? ' · ' + task.objectNumber : '')
    "
    @update:open="onOpenChange"
  >
    <div class="crm-fill">
      <div class="crm-fill__name">{{ task.name }}</div>
      <div class="crm-fill__chips">
        <span class="crm-fill__chip">
          <span class="crm-fill__chip-label">预估</span>{{ progress.estimate }} h
        </span>
        <span class="crm-fill__chip">
          <span class="crm-fill__chip-label">已填工时</span>{{ progress.filled }} h
        </span>
        <span class="crm-fill__chip">
          <span class="crm-fill__chip-label">剩余</span>{{ progress.remaining }} h
        </span>
      </div>
      <!-- 加载中的骨架：三个指标条 + 一行登记表单，形状贴近真实内容 -->
      <div v-if="loading" class="crm-fill__skeleton" aria-hidden="true">
        <div class="crm-fill__chips">
          <UiSkeleton v-for="i in 3" :key="i" width="76px" height="1.4em" />
        </div>
        <div class="crm-fill__row">
          <UiSkeleton width="150px" height="var(--input-h)" />
          <UiSkeleton width="56px" height="var(--button-h-sm)" />
        </div>
      </div>
      <template v-else>
        <div class="crm-fill__row">
          <span class="crm-fill__label">本次登记</span>
          <UiInput v-model="hoursInput" label="本次登记小时数" placeholder="小时数" :disabled="locked" />
          <span class="crm-fill__unit">h</span>
          <UiButton size="sm" :disabled="locked || progress.target <= 0" @click="fillToEstimate">
            填至预估
          </UiButton>
        </div>
        <div class="crm-fill__row">
          <UiSwitch v-model="markComplete" label="填完后标记任务完成" />
          <span class="crm-fill__switch-label">填完后标记任务完成</span>
        </div>
        <p v-if="locked" class="crm-fill__hint">该工时已提交审批，不能修改。</p>
        <p v-else-if="!line" class="crm-fill__hint">
          本周登记单里还没有该任务的工时行，保存后会新增一行。
        </p>
      </template>
      <p v-if="error" class="crm-fill__error" aria-live="polite">{{ error }}</p>
    </div>
    <template #footer>
      <UiButton @click="close">取消</UiButton>
      <UiButton
        variant="primary"
        :loading="saving"
        :disabled="loading || locked"
        @click="save"
      >
        保存
      </UiButton>
    </template>
  </UiDialog>
</template>

<style>
.crm-fill {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.crm-fill__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.crm-fill__name {
  font-size: var(--text-md);
  font-weight: var(--weight-medium);
}

.crm-fill__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.crm-fill__chip-label {
  margin-inline-end: var(--space-2);
  color: var(--color-text-tertiary);
}

.crm-fill__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.crm-fill__row .ui-input {
  flex: none;
  width: 150px;
}

.crm-fill__label {
  flex: none;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.crm-fill__unit {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.crm-fill__switch-label {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.crm-fill__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.crm-fill__error {
  color: var(--color-danger);
  font-size: var(--text-sm);
}
</style>
