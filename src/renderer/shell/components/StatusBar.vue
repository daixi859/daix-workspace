<script setup lang="ts">
// 状态栏是模块页面的一部分：条目由模块自己给出，空数组时整条不渲染。
import type { StatusItem } from '../types'

defineProps<{ items: StatusItem[]; label?: string }>()
</script>

<template>
  <footer v-if="items.length > 0" class="statusbar">
    <ul class="statusbar__items">
      <li v-if="label" class="statusbar__module">{{ label }}</li>
      <li
        v-for="(item, index) in items"
        :key="index"
        class="statusbar__item"
        :data-tone="item.tone ?? 'default'"
      >
        {{ item.text }}
      </li>
    </ul>
    <div class="statusbar__right">
      <span>数据保存在本机</span>
    </div>
  </footer>
</template>

<style>
.statusbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  height: var(--statusbar-h);
  padding-inline: var(--space-5);
  border-block-start: var(--hairline) solid var(--statusbar-border);
  background: var(--statusbar-bg);
  color: var(--statusbar-fg);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.statusbar__items {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  overflow: hidden;
  margin: 0;
  padding: 0;
  list-style: none;
}

.statusbar__module {
  color: var(--color-text-tertiary);
}

.statusbar__item {
  font-variant-numeric: tabular-nums;
}

.statusbar__item[data-tone='muted'] {
  color: var(--color-text-tertiary);
}

.statusbar__item[data-tone='accent'] {
  color: var(--accent-text);
}

.statusbar__item[data-tone='warning'] {
  color: var(--color-warning);
}

.statusbar__item[data-tone='danger'] {
  color: var(--color-danger);
}

.statusbar__right {
  display: flex;
  align-items: center;
  gap: var(--space-6);
}
</style>
