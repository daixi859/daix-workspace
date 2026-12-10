<script setup lang="ts">
import { ref } from 'vue'

withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    type?: 'text' | 'search' | 'date' | 'password'
    label?: string
    disabled?: boolean
    autofocus?: boolean
  }>(),
  { type: 'text', disabled: false, autofocus: false },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  enter: []
  escape: []
  /** input 真正失焦时发出;根元素是 label,blur 不冒泡,必须在这里显式转发。 */
  blur: []
}>()

const field = ref<HTMLInputElement | null>(null)

function focus(): void {
  field.value?.focus()
}

defineExpose({ focus })

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <label class="ui-input" :class="{ 'is-disabled': disabled }">
    <span v-if="$slots.prefix" class="ui-input__prefix"><slot name="prefix" /></span>
    <input
      ref="field"
      class="ui-input__field"
      :type="type"
      :value="modelValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :aria-label="label"
      :autofocus="autofocus"
      autocomplete="off"
      spellcheck="false"
      @input="onInput"
      @blur="$emit('blur')"
      @keydown.enter.prevent="$emit('enter')"
      @keydown.esc.stop="$emit('escape')"
    />
    <span v-if="$slots.suffix" class="ui-input__suffix"><slot name="suffix" /></span>
  </label>
</template>

<style>
.ui-input {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--input-h);
  padding-inline: var(--input-px);
  border: var(--hairline) solid var(--input-border);
  border-radius: var(--input-radius);
  background: var(--input-bg);
  color: var(--input-fg);
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background-color var(--duration-fast) var(--ease-out);
}

.ui-input:hover:not(.is-disabled) {
  border-color: var(--input-border-hover);
}

.ui-input:focus-within {
  border-color: var(--color-focus);
  outline: 2px solid var(--color-focus);
  outline-offset: -1px;
}

.ui-input.is-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ui-input__field {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  outline: none;
  background: transparent;
  font-size: var(--input-font);
  color: inherit;
}

.ui-input__field::placeholder {
  color: var(--input-placeholder);
}

.ui-input__prefix,
.ui-input__suffix {
  display: inline-flex;
  align-items: center;
  color: var(--color-text-tertiary);
}

.ui-input__prefix svg,
.ui-input__suffix svg {
  width: 14px;
  height: 14px;
}
</style>
