<script setup lang="ts">
import { Check, Minus } from '@lucide/vue'

withDefaults(
  defineProps<{
    modelValue: boolean
    indeterminate?: boolean
    label?: string
    disabled?: boolean
  }>(),
  { indeterminate: false, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

function onChange(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).checked)
}
</script>

<template>
  <label class="ui-checkbox" :class="{ 'is-disabled': disabled }">
    <input
      type="checkbox"
      class="ui-checkbox__input"
      :checked="modelValue"
      :indeterminate.prop="indeterminate"
      :disabled="disabled"
      :aria-label="label"
      @change="onChange"
    />
    <span class="ui-checkbox__box" aria-hidden="true">
      <Minus class="ui-checkbox__dash" />
      <Check class="ui-checkbox__mark" />
    </span>
    <span v-if="$slots.default" class="ui-checkbox__label"><slot /></span>
  </label>
</template>

<style>
.ui-checkbox {
  display: inline-flex;
  align-items: center;
  gap: var(--space-4);
  cursor: pointer;
}

.ui-checkbox.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-checkbox__input {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}

.ui-checkbox__box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--checkbox-size);
  height: var(--checkbox-size);
  border: var(--hairline) solid var(--color-border-control);
  border-radius: var(--checkbox-radius);
  background: var(--input-bg);
  color: var(--accent-on-solid);
  transition:
    background-color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.ui-checkbox__mark,
.ui-checkbox__dash {
  display: none;
  width: 10px;
  height: 10px;
  stroke-width: 3;
}

.ui-checkbox__input:checked + .ui-checkbox__box,
.ui-checkbox__input:indeterminate + .ui-checkbox__box {
  border-color: var(--accent-solid);
  background: var(--accent-solid);
}

.ui-checkbox__input:checked + .ui-checkbox__box .ui-checkbox__mark {
  display: block;
}

.ui-checkbox__input:indeterminate + .ui-checkbox__box .ui-checkbox__dash {
  display: block;
}

.ui-checkbox:hover .ui-checkbox__box {
  border-color: var(--color-border-strong);
}

.ui-checkbox__input:focus-visible + .ui-checkbox__box {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.ui-checkbox__label {
  font-size: var(--text-md);
}
</style>
