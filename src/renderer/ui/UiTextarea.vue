<script setup lang="ts">
withDefaults(
  defineProps<{ modelValue: string; label: string; rows?: number; monospace?: boolean }>(),
  { rows: 4, monospace: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}
</script>

<template>
  <textarea
    class="ui-textarea"
    :class="{ 'is-mono': monospace }"
    :rows="rows"
    :value="modelValue"
    :aria-label="label"
    spellcheck="false"
    @input="onInput"
  />
</template>

<style>
/* 与 UiInput 同一套边框与焦点语义 */
.ui-textarea {
  display: block;
  width: 100%;
  min-height: 96px;
  padding: var(--space-3) var(--input-px);
  border: var(--hairline) solid var(--input-border);
  border-radius: var(--input-radius);
  background: var(--input-bg);
  color: var(--input-fg);
  font-size: var(--input-font);
  line-height: 1.6;
  resize: vertical;
  outline: none;
}

.ui-textarea:focus {
  border-color: var(--color-focus);
  outline: 2px solid var(--color-focus);
  outline-offset: -1px;
}

.ui-textarea.is-mono {
  font-family: var(--font-mono);
}
</style>
