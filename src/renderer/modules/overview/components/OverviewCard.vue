<script setup lang="ts">
import type { Component } from 'vue'
import { ArrowRight } from '@lucide/vue'

withDefaults(
  defineProps<{
    title: string
    hint?: string
    icon?: Component
    actionLabel?: string
    tone?: 'default' | 'danger'
  }>(),
  { tone: 'default' },
)

defineEmits<{ action: [] }>()
</script>

<template>
  <section class="ov-card" :data-tone="tone">
    <header class="ov-card__head">
      <component :is="icon" v-if="icon" class="ov-card__icon" aria-hidden="true" />
      <h2 class="ov-card__title">{{ title }}</h2>
      <span v-if="hint" class="ov-card__hint">{{ hint }}</span>
      <button
        v-if="actionLabel"
        type="button"
        class="ov-card__action"
        :aria-label="actionLabel"
        @click="$emit('action')"
      >
        <span>{{ actionLabel }}</span>
        <ArrowRight aria-hidden="true" />
      </button>
    </header>
    <div class="ov-card__body"><slot /></div>
  </section>
</template>

<style>
.ov-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
  overflow: hidden;
}

.ov-card__head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 38px;
  padding-inline: var(--panel-pad);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.ov-card__icon {
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary);
}

.ov-card__title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.ov-card__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.ov-card__action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-start: auto;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.ov-card__action:hover {
  color: var(--color-text-primary);
}

.ov-card__action svg {
  width: 12px;
  height: 12px;
}

.ov-card[data-tone='danger'] .ov-card__title {
  color: var(--color-danger);
}

.ov-card__body {
  padding: var(--panel-pad);
}
</style>
