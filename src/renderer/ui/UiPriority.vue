<script setup lang="ts">
import type { Priority } from '@shared/types'

const props = defineProps<{ level: Priority }>()

const NAMES: Record<Priority, string> = {
  urgent: '紧急',
  high: '高',
  medium: '中',
  low: '低',
}
</script>

<template>
  <span
    class="ui-priority"
    :data-level="props.level"
    role="img"
    :aria-label="NAMES[props.level] + '优先级'"
    :title="NAMES[props.level]"
  >
    <i></i><i></i><i></i><i></i>
  </span>
</template>

<style>
.ui-priority {
  display: inline-flex;
  align-items: flex-end;
  gap: 1.5px;
  height: 13px;
  color: var(--color-border-strong);
}

.ui-priority i {
  width: 2.5px;
  border-radius: 1px;
  background: currentColor;
  opacity: 0.28;
}

.ui-priority i:nth-child(1) {
  height: 4px;
}
.ui-priority i:nth-child(2) {
  height: 7px;
}
.ui-priority i:nth-child(3) {
  height: 10px;
}
.ui-priority i:nth-child(4) {
  height: 13px;
}

.ui-priority[data-level='urgent'] {
  color: var(--color-danger);
}
.ui-priority[data-level='urgent'] i {
  opacity: 1;
}

.ui-priority[data-level='high'] {
  color: var(--color-warning);
}
.ui-priority[data-level='high'] i:nth-child(-n + 3) {
  opacity: 1;
}

.ui-priority[data-level='medium'] {
  color: var(--color-text-secondary);
}
.ui-priority[data-level='medium'] i:nth-child(-n + 2) {
  opacity: 1;
}

.ui-priority[data-level='low'] {
  color: var(--color-text-tertiary);
}
.ui-priority[data-level='low'] i:nth-child(1) {
  opacity: 1;
}
</style>
