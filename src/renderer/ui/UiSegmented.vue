<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  modelValue: string
  options: readonly { value: string; label: string; icon?: Component }[]
  label: string
}>()

defineEmits<{ 'update:modelValue': [value: string] }>()
</script>

<template>
  <div class="ui-segmented" role="radiogroup" :aria-label="label">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      class="ui-segmented__item"
      :class="{ 'is-active': option.value === modelValue }"
      :aria-checked="option.value === modelValue"
      @click="$emit('update:modelValue', option.value)"
    >
      <component
        :is="option.icon"
        v-if="option.icon"
        class="ui-segmented__icon"
        aria-hidden="true"
      />
      <span v-if="option.label">{{ option.label }}</span>
    </button>
  </div>
</template>

<style>
.ui-segmented {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  height: var(--segmented-h);
  padding: 2px;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--segmented-radius);
  background: var(--segmented-bg);
}

.ui-segmented__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  height: 100%;
  padding-inline: calc(var(--control-px) - 2px);
  border-radius: var(--segmented-item-radius);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  white-space: nowrap;
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.ui-segmented__item:hover:not(.is-active) {
  color: var(--color-text-primary);
}

.ui-segmented__item.is-active {
  background: var(--segmented-active-bg);
  color: var(--color-text-primary);
  box-shadow: 0 0 0 var(--hairline) var(--color-border-default);
}

.ui-segmented__icon {
  width: 14px;
  height: 14px;
}
</style>
