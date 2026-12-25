<script setup lang="ts">
import { computed } from 'vue'
import { Check, ChevronDown } from '@lucide/vue'
import UiMenu from './UiMenu.vue'
import UiMenuItem from './UiMenuItem.vue'
import type { SelectOption } from './types'

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: readonly SelectOption[]
    label: string
    align?: 'start' | 'end'
    size?: 'md' | 'sm'
    disabled?: boolean
  }>(),
  { align: 'start', size: 'md', disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const selected = computed(() => props.options.find((o) => o.value === props.modelValue) ?? null)
</script>

<template>
  <UiMenu :align="align" match-width>
    <template #trigger="{ trigger, open }">
      <button
        class="ui-select"
        :class="'is-' + size"
        v-bind="trigger"
        aria-haspopup="menu"
        :aria-expanded="open"
        :aria-label="label"
        :disabled="disabled"
      >
        <slot name="value" :option="selected">
          <span class="ui-select__value">{{ selected?.label ?? '未设置' }}</span>
        </slot>
        <ChevronDown class="ui-select__chevron" aria-hidden="true" />
      </button>
    </template>
    <UiMenuItem
      v-for="option in options"
      :key="option.value"
      role="menuitemradio"
      :checked="option.value === modelValue"
      @select="emit('update:modelValue', option.value)"
    >
      <template #check>
        <Check v-if="option.value === modelValue" />
      </template>
      <span class="ui-select__option">{{ option.label }}</span>
      <template v-if="option.hint" #hint>{{ option.hint }}</template>
    </UiMenuItem>
  </UiMenu>
</template>

<style>
.ui-select {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-width: 0;
  height: var(--control-h);
  padding-inline: var(--control-px);
  border: var(--hairline) solid var(--color-border-control);
  border-radius: var(--radius-md);
  background: var(--color-bg-raised);
  color: var(--color-text-primary);
  font-size: var(--text-md);
  text-align: start;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

.ui-select.is-sm {
  height: var(--control-h-sm);
  padding-inline: calc(var(--control-px) - 2px);
  font-size: var(--text-sm);
}

.ui-select:hover:not(:disabled) {
  border-color: var(--color-border-strong);
}

.ui-select:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-select[aria-expanded='true'] {
  border-color: var(--color-focus);
}

.ui-select__value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ui-select__chevron {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary);
}

.ui-select__option {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
