<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { parseDay, toIsoDay, today } from '@workbench/contracts/date'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiDialog from '@workbench/shell/ui/UiDialog.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiSegmented from '@workbench/shell/ui/UiSegmented.vue'
import { formatCount } from '../format'
import { pullRun, stats } from '../state'

const { dialog, pulling, start: startPull } = pullRun

const PRESETS = [
  { value: '7', label: '近 7 天' },
  { value: '30', label: '近 30 天' },
  { value: 'month', label: '本月' },
]

function presetRange(value: string): { start: string; end: string } {
  const end = today()
  const start = parseDay(end)
  if (value === 'month') start.setDate(1)
  else start.setDate(start.getDate() - Number(value) + 1)
  return { start: toIsoDay(start), end }
}

function applyPreset(value: string): void {
  const range = presetRange(value)
  startDate.value = range.start
  endDate.value = range.end
}

const startDate = ref('')
const endDate = ref('')
/** 当前命中的快捷区间；手动改了日期就不再是任何一个。 */
const preset = ref('custom')

watch(dialog, (value) => {
  if (value === 'range') applyPreset('7')
})

watch([startDate, endDate], ([start, end]) => {
  preset.value =
    PRESETS.find((option) => {
      const range = presetRange(option.value)
      return range.start === start && range.end === end
    })?.value ?? 'custom'
})

function onPreset(value: string): void {
  if (PRESETS.some((option) => option.value === value)) applyPreset(value)
}

const valid = computed(() =>
  Boolean(startDate.value && endDate.value && startDate.value <= endDate.value),
)

function close(): void {
  dialog.value = null
}

function confirmRange(): void {
  void startPull({ mode: 'range', startDate: startDate.value, endDate: endDate.value })
}

function confirmFull(): void {
  void startPull({ mode: 'full' })
}
</script>

<template>
  <UiDialog
    :open="dialog === 'range'"
    title="区间拉取"
    description="按发帖时间取回动态，含首尾两天。"
    size="sm"
    @update:open="close"
  >
    <div class="community-pull">
      <div class="field">
        <span class="field__label">快捷区间</span>
        <UiSegmented
          :model-value="preset"
          :options="PRESETS"
          label="快捷区间"
          @update:model-value="onPreset"
        />
      </div>
      <div class="community-pull__range">
        <UiInput v-model="startDate" type="date" label="开始日期" />
        <span class="community-pull__sep">至</span>
        <UiInput v-model="endDate" type="date" label="结束日期" />
      </div>
      <p v-if="startDate && endDate && !valid" class="community-pull__error">
        开始日期不能晚于结束日期
      </p>
    </div>
    <template #footer>
      <UiButton @click="close">取消</UiButton>
      <UiButton variant="primary" :disabled="!valid || pulling" @click="confirmRange">
        开始拉取
      </UiButton>
    </template>
  </UiDialog>

  <UiDialog
    :open="dialog === 'full'"
    title="全量拉取"
    description="从最新一条拉到最早一条。"
    size="sm"
    @update:open="close"
  >
    <div class="community-pull">
      <p class="community-pull__text">
        约 95 次列表请求，5 分钟左右。已有的动态逐条覆盖，本机多出来的（远端已删除的）不会删。
      </p>
      <p v-if="stats.pendingComments > 0" class="community-pull__text">
        另有 {{ formatCount(stats.pendingComments) }}
        条动态的评论还没取全，会一并补齐，第一次可能要一两个小时；中途取消后重跑会接着补。
      </p>
    </div>
    <template #footer>
      <UiButton @click="close">取消</UiButton>
      <UiButton variant="primary" :disabled="pulling" @click="confirmFull">开始拉取</UiButton>
    </template>
  </UiDialog>
</template>

<style>
.community-pull {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  font-size: var(--text-md);
}

.community-pull__range {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.community-pull__range .ui-input {
  flex: 1;
}

.community-pull__sep,
.community-pull__text {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.community-pull__error {
  color: var(--color-danger);
  font-size: var(--text-sm);
}
</style>
