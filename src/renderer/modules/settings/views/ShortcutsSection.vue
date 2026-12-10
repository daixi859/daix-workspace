<script setup lang="ts">
import { computed } from 'vue'
import { formatShortcut } from '@renderer/lib/shortcut'
import { manifestById } from '@renderer/shell/registry'
import { enabledModules } from '@renderer/shell/state'
import SettingsSection from '@renderer/shell/components/SettingsSection.vue'
import UiKbd from '@renderer/ui/UiKbd.vue'

/** 模块快捷键从清单里读：模块声明什么，这里就显示什么，不再手抄。 */
const moduleRows = computed(() =>
  enabledModules.value.flatMap((id) => {
    const manifest = manifestById.get(id)
    if (!manifest?.shortcuts) return []
    return manifest.shortcuts().map((shortcut) => ({
      keys: shortcut.key,
      label: manifest.title + ' · ' + shortcut.label,
    }))
  }),
)

/** 按顺序切换模块的键位跟启用模块数走；外壳最多认到 Mod+9。 */
const switchKeys = computed(() => {
  const count = Math.min(enabledModules.value.length, 9)
  return count <= 1 ? 'Mod+1' : 'Mod+1 … Mod+' + count
})

const groups = computed(() =>
  [
    {
      title: '全局',
      items: [
        { keys: 'Mod+B', label: '展开 / 收起模块侧边栏' },
        { keys: 'Mod+\\', label: '展开 / 收起检查器' },
        { keys: 'Mod+,', label: '打开外观设置' },
        { keys: switchKeys.value, label: '按顺序切换模块' },
        { keys: 'Esc', label: '关闭当前浮层' },
        { keys: 'F12', label: '打开 / 关闭开发者工具' },
      ],
    },
    {
      title: '模块',
      items: [...moduleRows.value, { keys: 'Enter', label: '列表：执行当前选中项' }],
    },
  ].filter((group) => group.items.length > 0),
)
</script>

<template>
  <SettingsSection title="快捷键" hint="这一版只做展示，还不能改键。">
    <div v-for="group in groups" :key="group.title" class="shortcut-group">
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
