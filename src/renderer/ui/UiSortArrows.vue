<script setup lang="ts">
import type { UiSortOrder } from './types'

// 排序方向指示：上下两个三角固定展示，当前方向点亮主题色，
// 未排序时两个都是弱化的默认色。
defineProps<{ order: UiSortOrder | null }>()
</script>

<template>
  <span class="ui-sort-arrows" aria-hidden="true">
    <svg class="ui-sort-arrow" :class="{ 'is-active': order === 'asc' }" viewBox="0 0 8 5">
      <path d="M4 0 8 5H0z" />
    </svg>
    <svg class="ui-sort-arrow" :class="{ 'is-active': order === 'desc' }" viewBox="0 0 8 5">
      <path d="m4 5-4-5h8z" />
    </svg>
  </span>
</template>

<style>
.ui-sort-arrows {
  display: inline-flex;
  flex-direction: column;
  gap: var(--sort-arrow-gap);
}

.ui-sort-arrow {
  width: var(--sort-arrow-w);
  height: var(--sort-arrow-h);
  fill: currentColor;
  opacity: 0.35;
  transition:
    fill var(--duration-fast) var(--ease-out),
    opacity var(--duration-fast) var(--ease-out);
}

.ui-sort-arrow.is-active {
  fill: var(--accent-text);
  opacity: 1;
}
</style>