<script setup lang="ts">
// 状态栏按页面区分：概览页平铺全部启用模块的条目（显隐与顺序可在概览设置里调），
// 其他页面只显示当前模块自己的条目，原始展示、不受配置影响。
import { useActiveModule } from '../active'
import { statusBarGroups } from '../overview'

const groups = statusBarGroups(useActiveModule())
</script>

<template>
  <footer v-if="groups.length > 0" class="statusbar">
    <ul class="statusbar__items">
      <li v-for="group in groups" :key="group.id" class="statusbar__group">
        <span class="statusbar__module">{{ group.title }}</span>
        <span
          v-for="(item, index) in group.items"
          :key="index"
          class="statusbar__item"
          :data-tone="item.tone ?? 'default'"
        >
          {{ item.text }}
        </span>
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

.statusbar__group {
  display: inline-flex;
  align-items: center;
  gap: var(--space-4);
}

/* 组间细分隔线：模块名是分组锚点，条目跟着本组走 */
.statusbar__group + .statusbar__group {
  margin-inline-start: var(--space-2);
  padding-inline-start: var(--space-4);
  border-inline-start: var(--hairline) solid var(--color-border-subtle);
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