<script setup lang="ts">
/** 检查器：本篇目录。点击滚动到小节，不做路由跳转。 */
import type { TocHeading } from '../book/model'

const props = defineProps<{ headings: TocHeading[] }>()
const emit = defineEmits<{ jump: [id: string] }>()
</script>

<template>
  <nav class="book-toc" aria-label="本篇目录">
    <button
      v-for="heading in props.headings"
      :key="heading.id"
      type="button"
      class="book-toc__link"
      :class="{ 'is-sub': heading.level === 3 }"
      @click="emit('jump', heading.id)"
    >
      {{ heading.text }}
    </button>
  </nav>
</template>

<style>
.book-toc {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-4) var(--space-5) var(--space-8);
}

.book-toc__link {
  padding: 4px var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
  text-align: start;
}

.book-toc__link:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.book-toc__link.is-sub {
  padding-inline-start: var(--book-toc-indent);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
</style>
