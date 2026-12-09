<script setup lang="ts">
withDefaults(defineProps<{ modelValue?: boolean; label: string; disabled?: boolean }>(), {
  modelValue: false,
  disabled: false,
})

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

function onChange(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).checked)
}
</script>

<template>
  <input
    type="checkbox"
    class="ui-checkbox"
    :checked="modelValue"
    :disabled="disabled"
    :aria-label="label"
    @change="onChange"
  />
</template>

<style>
.ui-checkbox {
  flex: none;
  width: 13px;
  height: 13px;
  margin: 0;
  accent-color: var(--accent-solid);
  cursor: pointer;
}

.ui-checkbox:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
