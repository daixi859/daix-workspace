<script setup lang="ts">
import type { Component } from 'vue'
import UiSpinner from './UiSpinner.vue'

withDefaults(
  defineProps<{
    icon: Component
    label: string
    active?: boolean
    disabled?: boolean
    /** 进行中的异步动作：图标位换转圈，按钮保持禁用直到完成。 */
    loading?: boolean
    size?: 'md' | 'sm' | 'xs'
  }>(),
  { active: false, disabled: false, loading: false, size: 'md' },
)

defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <button
    type="button"
    class="ui-icon-button"
    :class="['is-' + size, { 'is-active': active }]"
    :aria-label="label"
    :aria-busy="loading || undefined"
    :disabled="disabled || loading"
    @click="$emit('click', $event)"
  >
    <UiSpinner v-if="loading" :size="size" class="ui-icon-button__icon" />
    <component :is="icon" v-else class="ui-icon-button__icon" aria-hidden="true" />
  </button>
</template>

<style>
.ui-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* 交互目标不小于 24×24 */
  min-width: 24px;
  min-height: 24px;
  width: var(--control-h);
  height: var(--control-h);
  border-radius: var(--button-radius);
  color: var(--button-ghost-fg);
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-icon-button.is-sm {
  width: var(--control-h-sm);
  height: var(--control-h-sm);
}

/* xs 是表头内嵌的紧凑档，交互目标可以让出 24px 下限 */
.ui-icon-button.is-xs {
  min-width: 0;
  min-height: 0;
  width: var(--icon-button-h-xs);
  height: var(--icon-button-h-xs);
}

.ui-icon-button.is-xs .ui-icon-button__icon {
  width: 12px;
  height: 12px;
}

.ui-icon-button:hover:not(:disabled) {
  background: var(--button-ghost-bg-hover);
  color: var(--color-text-primary);
}

.ui-icon-button.is-active {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.ui-icon-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ui-icon-button__icon {
  width: 16px;
  height: 16px;
}

.ui-icon-button.is-sm .ui-icon-button__icon {
  width: 14px;
  height: 14px;
}
</style>
