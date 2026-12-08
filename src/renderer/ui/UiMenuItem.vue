<script setup lang="ts">
import { inject } from 'vue'
import { menuKey } from './keys'

const props = withDefaults(
  defineProps<{
    role?: 'menuitem' | 'menuitemradio' | 'menuitemcheckbox'
    checked?: boolean
    disabled?: boolean
    destructive?: boolean
    keepOpen?: boolean
  }>(),
  { role: 'menuitem', checked: false, disabled: false, destructive: false, keepOpen: false },
)

const emit = defineEmits<{ select: [] }>()
const menu = inject(menuKey, null)

function onClick(): void {
  if (props.disabled) return
  emit('select')
  if (!props.keepOpen) menu?.close()
}
</script>

<template>
  <button
    type="button"
    class="ui-menu-item"
    :role="role"
    :disabled="disabled"
    :aria-checked="role === 'menuitem' ? undefined : checked"
    :class="{ 'is-destructive': destructive }"
    @click="onClick"
  >
    <span v-if="role !== 'menuitem'" class="ui-menu-item__check" aria-hidden="true">
      <slot name="check" />
    </span>
    <span class="ui-menu-item__label"><slot /></span>
    <span v-if="$slots.hint" class="ui-menu-item__hint"><slot name="hint" /></span>
  </button>
</template>

<style>
.ui-menu-item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  height: var(--menu-item-h);
  padding-inline: var(--menu-item-px);
  border-radius: var(--menu-item-radius);
  color: var(--menu-item-fg);
  font-size: var(--text-md);
  text-align: start;
  white-space: nowrap;
}

.ui-menu-item:hover:not(:disabled),
.ui-menu-item:focus {
  background: var(--menu-item-bg-hover);
}

.ui-menu-item:focus-visible {
  outline: var(--hairline) solid var(--accent-border);
  outline-offset: -1px;
}

.ui-menu-item:active:not(:disabled) {
  background: var(--menu-item-bg-active);
}

.ui-menu-item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ui-menu-item.is-destructive {
  color: var(--color-danger);
}

.ui-menu-item__check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--accent-text);
}

.ui-menu-item__check svg {
  width: 14px;
  height: 14px;
  stroke-width: 2.5;
}

.ui-menu-item__label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui-menu-item__hint {
  flex: none;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.ui-menu-item__hint svg {
  width: 14px;
  height: 14px;
}
</style>
