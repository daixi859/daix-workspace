<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string
    placeholder?: string
    label?: string
    rows?: number
    disabled?: boolean
  }>(),
  { rows: 4, disabled: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}
</script>

<template>
  <textarea
    class="ui-textarea"
    :value="modelValue"
    :rows="rows"
    :placeholder="placeholder"
    :disabled="disabled"
    :aria-label="label"
    spellcheck="false"
    @input="onInput"
  ></textarea>
</template>

<style>
.ui-textarea {
  display: block;
  width: 100%;
  padding: var(--space-3) var(--input-px);
  border: var(--hairline) solid var(--input-border);
  border-radius: var(--input-radius);
  background: var(--input-bg);
  color: var(--input-fg);
  font-size: var(--input-font);
  line-height: var(--leading-normal);
  resize: vertical;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.ui-textarea:hover:not(:disabled) {
  border-color: var(--input-border-hover);
}

.ui-textarea:focus-visible {
  border-color: var(--color-focus);
  outline: 2px solid var(--color-focus);
  outline-offset: -1px;
}

.ui-textarea::placeholder {
  color: var(--input-placeholder);
}
</style>
