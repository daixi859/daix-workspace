<script setup lang="ts">
import { toasts } from '../state'
</script>

<template>
  <div class="toasts" role="status" aria-live="polite">
    <div v-for="item in toasts" :key="item.id" class="toast" :data-tone="item.tone">
      {{ item.message }}
    </div>
  </div>
</template>

<style>
.toasts {
  position: fixed;
  inset-block-end: calc(var(--statusbar-h) + var(--space-5));
  inset-inline-end: var(--space-6);
  z-index: 20;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-3);
  pointer-events: none;
}

.toast {
  padding: var(--space-3) var(--space-6);
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-md);
  background: var(--color-bg-overlay);
  box-shadow: var(--menu-shadow);
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  animation: toast-in var(--duration-base) var(--ease-out);
}

.toast[data-tone='success'] {
  border-color: var(--color-success);
}

.toast[data-tone='danger'] {
  border-color: var(--color-danger);
}

@keyframes toast-in {
  from {
    opacity: 0;
    translate: 0 6px;
  }
}
</style>
