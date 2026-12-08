<script setup lang="ts">
import { computed } from 'vue'
import { formatShortcut } from '@renderer/lib/shortcut'
import UiKbd from '@renderer/ui/UiKbd.vue'
import { useActiveModule } from '../active'

const active = useActiveModule()
const items = computed(() => active.value?.status?.() ?? [])
</script>

<template>
  <footer class="statusbar">
    <ul class="statusbar__items">
      <li v-for="(item, index) in items" :key="index" :data-tone="item.tone ?? 'default'">
        {{ item.text }}
      </li>
    </ul>
    <div class="statusbar__right">
      <span class="statusbar__hint"><UiKbd :keys="formatShortcut('Mod+K')" />命令</span>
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
  gap: var(--space-6);
  min-width: 0;
  overflow: hidden;
}

.statusbar__items li {
  font-variant-numeric: tabular-nums;
}

.statusbar__items li[data-tone='muted'] {
  color: var(--color-text-tertiary);
}

.statusbar__items li[data-tone='accent'] {
  color: var(--accent-text);
}

.statusbar__items li[data-tone='warning'] {
  color: var(--color-warning);
}

.statusbar__items li[data-tone='danger'] {
  color: var(--color-danger);
}

.statusbar__right {
  display: flex;
  align-items: center;
  gap: var(--space-6);
}

.statusbar__hint {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}
</style>
