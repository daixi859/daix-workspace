<script setup lang="ts">
withDefaults(defineProps<{ active?: boolean }>(), { active: false })

defineEmits<{ click: [] }>()
</script>

<template>
  <button
    type="button"
    class="ui-list-row"
    :class="{ 'is-active': active }"
    @click="$emit('click')"
  >
    <slot name="prefix" />
    <span class="ui-list-row__title"><slot /></span>
    <slot name="trailing" />
  </button>
</template>

<style>
.ui-list-row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  min-height: var(--row-h);
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  text-align: start;
}

.ui-list-row:hover,
.ui-list-row.is-active {
  color: var(--color-text-primary);
}

.ui-list-row:hover {
  background: var(--color-bg-hover);
}

.ui-list-row.is-active {
  background: var(--color-bg-selected);
}

.ui-list-row__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
