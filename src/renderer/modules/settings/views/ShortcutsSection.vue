<script setup lang="ts">
import { formatShortcut } from '@renderer/lib/shortcut'
import UiKbd from '@renderer/ui/UiKbd.vue'
import SettingsSection from '@renderer/shell/components/SettingsSection.vue'

const GROUPS = [
  {
    title: '全局',
    items: [
      { keys: 'Mod+B', label: '展开 / 收起模块侧边栏' },
      { keys: 'Mod+\\', label: '展开 / 收起检查器' },
      { keys: 'Mod+,', label: '打开外观设置' },
      { keys: 'Mod+1 … Mod+3', label: '按顺序切换模块' },
      { keys: 'Esc', label: '关闭当前浮层' },
      { keys: 'F12', label: '打开 / 关闭开发者工具' },
    ],
  },
  {
    title: '模块',
    items: [
      { keys: 'Mod+N', label: '新建文档' },
      { keys: 'Enter', label: '列表：执行选中项' },
    ],
  },
]
</script>

<template>
  <SettingsSection title="快捷键" hint="这一版只做展示，还不能改键。">

    <div v-for="group in GROUPS" :key="group.title" class="shortcut-group">
      <h3 class="section-title">{{ group.title }}</h3>
      <dl class="shortcut-list">
        <div v-for="item in group.items" :key="item.keys" class="shortcut-row">
          <dt>{{ item.label }}</dt>
          <dd><UiKbd :keys="formatShortcut(item.keys)" /></dd>
        </div>
      </dl>
    </div>
  </SettingsSection>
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
