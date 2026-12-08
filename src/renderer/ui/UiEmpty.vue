<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{ icon: Component; title: string; description?: string }>()
</script>

<template>
  <div class="ui-empty">
    <component :is="icon" class="ui-empty__icon" aria-hidden="true" />
    <p class="ui-empty__title">{{ title }}</p>
    <p v-if="description" class="ui-empty__description">{{ description }}</p>
    <div v-if="$slots.default" class="ui-empty__action"><slot /></div>
  </div>
</template>

<style>
.ui-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-10) var(--space-7);
  text-align: center;
}

.ui-empty__icon {
  width: 22px;
  height: 22px;
  margin-block-end: var(--space-2);
  color: var(--color-text-tertiary);
  stroke-width: 1.5;
}

.ui-empty__title {
  font-size: var(--text-md);
  font-weight: var(--weight-medium);
  color: var(--color-text-primary);
}

.ui-empty__description {
  max-width: 34ch;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.ui-empty__action {
  margin-block-start: var(--space-4);
}
</style>
