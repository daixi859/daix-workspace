<script setup lang="ts">
withDefaults(defineProps<{ modelValue: boolean; label: string; disabled?: boolean }>(), {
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
    role="switch"
    class="ui-switch"
    :checked="modelValue"
    :disabled="disabled"
    :aria-label="label"
    @change="onChange"
  />
</template>

<style>
.ui-switch {
  position: relative;
  flex: none;
  width: var(--switch-w);
  height: var(--switch-h);
  margin: 0;
  border: var(--hairline) solid var(--color-border-control);
  border-radius: var(--radius-full);
  background: var(--color-bg-sunken);
  appearance: none;
  cursor: pointer;
  transition:
    background-color var(--duration-base) var(--ease-out),
    border-color var(--duration-base) var(--ease-out);
}

.ui-switch::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 2px;
  width: calc(var(--switch-h) - 6px);
  height: calc(var(--switch-h) - 6px);
  border-radius: var(--radius-full);
  background: var(--color-text-secondary);
  translate: 0 -50%;
  transition:
    translate var(--duration-base) var(--ease-out),
    background-color var(--duration-base) var(--ease-out);
}

.ui-switch:checked {
  border-color: var(--accent-solid);
  background: var(--accent-solid);
}

.ui-switch:checked::after {
  translate: calc(var(--switch-w) - var(--switch-h)) -50%;
  background: var(--accent-on-solid);
}

.ui-switch:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
