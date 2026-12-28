<script setup lang="ts">
/** 实验侧栏：28 个交互章节的顺序列表，以及回译文目录的入口。 */
import { demoPages } from '../demos/registry.ts'

const props = defineProps<{ current: string }>()
const emit = defineEmits<{ select: [slug: string]; book: [] }>()
</script>

<template>
  <div class="lab-sidebar">
    <button type="button" class="lab-sidebar__book" @click="emit('book')">
      <span aria-hidden="true">←</span>
      译文目录
    </button>
    <p class="lab-sidebar__hint">{{ demoPages.length }} 个交互实验</p>
    <nav class="lab-sidebar__list" aria-label="交互实验目录">
      <button
        v-for="demo in demoPages"
        :key="demo.slug"
        type="button"
        class="lab-sidebar__row"
        :class="{ 'is-active': demo.slug === props.current }"
        :title="demo.title"
        @click="emit('select', demo.slug)"
      >
        <span class="lab-sidebar__number">{{ demo.number }}</span>
        <span class="lab-sidebar__title">{{ demo.navTitle }}</span>
      </button>
    </nav>
  </div>
</template>

<style>
.lab-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-height: 0;
  padding: var(--space-5) var(--space-7) var(--space-8);
}

.lab-sidebar__book {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  align-self: flex-start;
  padding: 4px var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.lab-sidebar__book:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.lab-sidebar__hint {
  padding-inline: var(--space-2);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.lab-sidebar__list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-height: 0;
  overflow-y: auto;
}

.lab-sidebar__row {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  width: 100%;
  min-height: 30px;
  padding: 4px var(--space-2) 4px var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  text-align: start;
}

.lab-sidebar__row:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.lab-sidebar__row.is-active {
  background: var(--color-bg-selected);
  color: var(--color-text-primary);
}

.lab-sidebar__number {
  flex: none;
  min-width: 2em;
  color: var(--color-text-tertiary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.lab-sidebar__row.is-active .lab-sidebar__number {
  color: var(--accent-text);
}

.lab-sidebar__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
