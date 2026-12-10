<script setup lang="ts">
import { ArrowDown, ArrowUp } from '@lucide/vue'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiSwitch from '@renderer/ui/UiSwitch.vue'
import {
  moveCard,
  moveStatusGroup,
  overviewCardRows,
  resetOverview,
  setCardVisible,
  setStatusVisible,
  statusBarRows,
} from '@renderer/shell/overview'
import type { ModuleId } from '@shared/types'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ 'update:open': [open: boolean] }>()

function canMoveCard(key: string, direction: -1 | 1): boolean {
  const keys = overviewCardRows.value.map((row) => row.key)
  const from = keys.indexOf(key)
  const to = from + direction
  return from >= 0 && to >= 0 && to < keys.length
}

function canMoveStatus(id: ModuleId, direction: -1 | 1): boolean {
  const ids = statusBarRows.value.map((row) => row.id)
  const from = ids.indexOf(id)
  const to = from + direction
  return from >= 0 && to >= 0 && to < ids.length
}
</script>

<template>
  <UiDialog
    :open="$props.open"
    title="概览设置"
    description="调整卡片的显示与顺序；状态栏部分只在概览页生效，其他页面显示当前模块自己的状态。改动即时保存。"
    @update:open="emit('update:open', $event)"
  >
    <section class="ov-settings__group">
      <h3 class="ov-settings__title">概览卡片</h3>
      <ul class="ov-settings__list">
        <li v-for="row in overviewCardRows" :key="row.key" class="ov-settings__row">
          <span class="ov-settings__text">
            <span class="ov-settings__name">{{ row.label }}</span>
            <span class="ov-settings__hint">{{ row.moduleTitle }}</span>
          </span>
          <span class="ov-settings__move">
            <UiIconButton
              :icon="ArrowUp"
              label="上移"
              size="sm"
              :disabled="!canMoveCard(row.key, -1)"
              @click="moveCard(row.key, -1)"
            />
            <UiIconButton
              :icon="ArrowDown"
              label="下移"
              size="sm"
              :disabled="!canMoveCard(row.key, 1)"
              @click="moveCard(row.key, 1)"
            />
          </span>
          <UiSwitch
            :model-value="!row.hidden"
            :label="'显示 ' + row.label"
            @update:model-value="(value) => setCardVisible(row.key, value)"
          />
        </li>
        <li v-if="overviewCardRows.length === 0" class="ov-settings__empty">
          没有已启用模块注册的卡片
        </li>
      </ul>
    </section>

    <section class="ov-settings__group">
      <h3 class="ov-settings__title">状态栏</h3>
      <ul class="ov-settings__list">
        <li v-for="row in statusBarRows" :key="row.id" class="ov-settings__row">
          <span class="ov-settings__text">
            <span class="ov-settings__name">{{ row.title }}</span>
            <span class="ov-settings__hint">状态栏条目</span>
          </span>
          <span class="ov-settings__move">
            <UiIconButton
              :icon="ArrowUp"
              label="上移"
              size="sm"
              :disabled="!canMoveStatus(row.id, -1)"
              @click="moveStatusGroup(row.id, -1)"
            />
            <UiIconButton
              :icon="ArrowDown"
              label="下移"
              size="sm"
              :disabled="!canMoveStatus(row.id, 1)"
              @click="moveStatusGroup(row.id, 1)"
            />
          </span>
          <UiSwitch
            :model-value="!row.hidden"
            :label="'显示 ' + row.title + ' 的状态栏条目'"
            @update:model-value="(value) => setStatusVisible(row.id, value)"
          />
        </li>
        <li v-if="statusBarRows.length === 0" class="ov-settings__empty">
          没有已启用模块注册的状态栏条目
        </li>
      </ul>
    </section>

    <template #footer>
      <UiButton variant="ghost" @click="resetOverview()">恢复默认</UiButton>
    </template>
  </UiDialog>
</template>

<style>
.ov-settings__group + .ov-settings__group {
  margin-block-start: var(--space-6);
}

.ov-settings__title {
  margin: 0 0 var(--space-3);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-secondary);
}

.ov-settings__list {
  display: flex;
  flex-direction: column;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.ov-settings__row {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  /* 双行文本（名字 + 模块名）不设死行高，用间距撑起，密度与字号缩放自然生效 */
  padding-block: var(--space-2);
  padding-inline: var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-raised);
}

.ov-settings__row:last-child {
  border-block-end: 0;
}

.ov-settings__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.ov-settings__name {
  font-size: var(--text-md);
}

.ov-settings__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.ov-settings__move {
  display: flex;
  gap: 1px;
}

.ov-settings__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
  background: var(--color-bg-raised);
}
</style>