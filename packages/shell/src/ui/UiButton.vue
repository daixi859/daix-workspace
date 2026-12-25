<script setup lang="ts">
import type { Component } from 'vue'
import UiSpinner from './UiSpinner.vue'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'md' | 'sm'
    icon?: Component
    iconOnly?: boolean
    type?: 'button' | 'submit'
    disabled?: boolean
    /** 进行中的异步动作：图标位换转圈，按钮保持禁用直到完成。 */
    loading?: boolean
    label?: string
  }>(),
  {
    variant: 'secondary',
    size: 'md',
    type: 'button',
    iconOnly: false,
    disabled: false,
    loading: false,
  },
)

defineEmits<{ click: [event: MouseEvent] }>()
</script>

<template>
  <button
    :type="type"
    class="ui-button"
    :class="['is-' + variant, 'is-' + size, { 'is-icon-only': iconOnly }]"
    :disabled="disabled || loading"
    :aria-busy="loading || undefined"
    :aria-label="label"
    @click="$emit('click', $event)"
  >
    <UiSpinner v-if="loading" size="sm" class="ui-button__icon" />
    <component :is="icon" v-else-if="icon" class="ui-button__icon" aria-hidden="true" />
    <span v-if="$slots.default" class="ui-button__label"><slot /></span>
  </button>
</template>

<style>
.ui-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--button-gap);
  height: var(--button-h);
  padding-inline: var(--button-px);
  border: var(--hairline) solid transparent;
  border-radius: var(--button-radius);
  font-size: var(--button-font);
  font-weight: var(--weight-medium);
  line-height: 1;
  white-space: nowrap;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-button.is-sm {
  height: var(--button-h-sm);
  padding-inline: calc(var(--button-px) - 2px);
  font-size: var(--text-sm);
}

.ui-button.is-icon-only {
  width: var(--button-h);
  padding-inline: 0;
}

.ui-button.is-sm.is-icon-only {
  width: var(--button-h-sm);
}

.ui-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ui-button.is-primary {
  background: var(--button-primary-bg);
  color: var(--button-primary-fg);
}

.ui-button.is-primary:hover:not(:disabled) {
  background: var(--button-primary-bg-hover);
}

.ui-button.is-secondary {
  border-color: var(--button-secondary-border);
  background: var(--button-secondary-bg);
  color: var(--button-secondary-fg);
}

.ui-button.is-secondary:hover:not(:disabled) {
  background: var(--button-secondary-bg-hover);
}

.ui-button.is-ghost {
  color: var(--button-ghost-fg);
}

.ui-button.is-ghost:hover:not(:disabled) {
  background: var(--button-ghost-bg-hover);
  color: var(--color-text-primary);
}

.ui-button.is-danger {
  background: var(--button-danger-bg);
  color: var(--button-danger-fg);
}

.ui-button.is-danger:hover:not(:disabled) {
  background: color-mix(in oklch, var(--button-danger-bg) 86%, black);
}

.ui-button__icon {
  width: 14px;
  height: 14px;
}
</style>
