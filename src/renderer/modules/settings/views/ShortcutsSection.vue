<script setup lang="ts">
import { formatShortcut } from '@renderer/lib/shortcut'
import UiKbd from '@renderer/ui/UiKbd.vue'

const GROUPS = [
  {
    title: '全局',
    items: [
      { keys: 'Mod+K', label: '打开命令面板' },
      { keys: 'Mod+B', label: '展开 / 收起模块侧边栏' },
      { keys: 'Mod+\\', label: '展开 / 收起检查器' },
      { keys: 'Mod+,', label: '打开外观设置' },
      { keys: 'Mod+1 … Mod+5', label: '按顺序切换模块' },
      { keys: 'Esc', label: '关闭当前浮层' },
    ],
  },
  {
    title: '模块',
    items: [
      { keys: 'Mod+N', label: '在当前模块新建（任务 / 文档 / 项目）' },
      { keys: 'Mod+Enter', label: '任务：在检查器里保存描述' },
      { keys: 'Enter', label: '列表与命令面板：执行选中项' },
    ],
  },
]
</script>

<template>
  <section class="settings__group">
    <h2 class="settings__group-title">快捷键</h2>
    <p class="settings__group-hint">这一版只做展示，还不能改键。</p>

    <div v-for="group in GROUPS" :key="group.title" class="shortcut-group">
      <h3 class="section-title">{{ group.title }}</h3>
      <dl class="shortcut-list">
        <div v-for="item in group.items" :key="item.keys" class="shortcut-row">
          <dt>{{ item.label }}</dt>
          <dd><UiKbd :keys="formatShortcut(item.keys)" /></dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<style>
.shortcut-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 620px;
}

.shortcut-list {
  margin: 0;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.shortcut-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-3) var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-raised);
  font-size: var(--text-md);
}

.shortcut-row:last-child {
  border-block-end: 0;
}

.shortcut-row dt {
  color: var(--color-text-secondary);
}

.shortcut-row dd {
  margin: 0;
}
</style>
