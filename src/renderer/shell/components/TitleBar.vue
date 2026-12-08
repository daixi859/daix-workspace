<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Moon, PanelLeft, PanelRight, Search, Sun } from '@lucide/vue'
import { service } from '@renderer/data/service'
import { formatShortcut } from '@renderer/lib/shortcut'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiKbd from '@renderer/ui/UiKbd.vue'
import { useActiveModule } from '../active'
import {
  inspectorOpen,
  paletteOpen,
  resolvedTheme,
  sidebarCollapsed,
  toggleInspector,
  toggleSidebar,
  toggleTheme,
} from '../state'

const active = useActiveModule()
const isMac = service.platform === 'darwin'
const maximized = ref(false)
let stop: (() => void) | undefined

onMounted(async () => {
  maximized.value = await service.window.isMaximized()
  stop = service.window.onMaximizedChange((value) => {
    maximized.value = value
  })
})

onBeforeUnmount(() => stop?.())

const hasSidebar = computed(() => Boolean(active.value?.sidebar))
const hasInspector = computed(() => Boolean(active.value?.inspector))
const themeLabel = computed(() =>
  resolvedTheme.value === 'dark' ? '切换到亮色主题' : '切换到暗色主题',
)
</script>

<template>
  <header class="titlebar" :class="{ 'is-mac': isMac }">
    <div class="titlebar__left">
      <span class="titlebar__mark" aria-hidden="true">
        <svg viewBox="0 0 16 16">
          <rect x="1" y="1" width="6" height="6" rx="1.5" />
          <rect x="9" y="1" width="6" height="6" rx="1.5" />
          <rect x="1" y="9" width="6" height="6" rx="1.5" />
          <rect class="is-accent" x="9" y="9" width="6" height="6" rx="1.5" />
        </svg>
      </span>
      <span class="titlebar__app">Daix Workspace</span>
      <span class="titlebar__crumb" aria-hidden="true">/</span>
      <span class="titlebar__module">{{ active?.title ?? '' }}</span>
    </div>

    <div class="titlebar__center">
      <button type="button" class="titlebar__search" @click="paletteOpen = true">
        <Search aria-hidden="true" />
        <span>搜索任务、文档，或运行命令</span>
        <UiKbd :keys="formatShortcut('Mod+K')" />
      </button>
    </div>

    <div class="titlebar__right">
      <UiIconButton
        v-if="hasSidebar"
        :icon="PanelLeft"
        :label="sidebarCollapsed ? '展开模块侧边栏' : '收起模块侧边栏'"
        size="sm"
        :active="!sidebarCollapsed"
        @click="toggleSidebar"
      />
      <UiIconButton
        v-if="hasInspector"
        :icon="PanelRight"
        :label="inspectorOpen ? '收起检查器' : '展开检查器'"
        size="sm"
        :active="inspectorOpen"
        @click="toggleInspector"
      />
      <UiIconButton
        :icon="resolvedTheme === 'dark' ? Sun : Moon"
        :label="themeLabel"
        size="sm"
        @click="toggleTheme"
      />
      <div v-if="!isMac" class="titlebar__controls">
        <button
          type="button"
          class="window-control"
          aria-label="最小化"
          @click="service.window.minimize()"
        >
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 5h10" /></svg>
        </button>
        <button
          type="button"
          class="window-control"
          :aria-label="maximized ? '还原' : '最大化'"
          @click="service.window.toggleMaximize()"
        >
          <svg v-if="!maximized" viewBox="0 0 10 10" aria-hidden="true">
            <rect x="0.5" y="0.5" width="9" height="9" />
          </svg>
          <svg v-else viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2.5 2.5v-2h7.5v7.5h-2" />
            <rect x="0.5" y="2.5" width="7" height="7" />
          </svg>
        </button>
        <button
          type="button"
          class="window-control is-close"
          aria-label="关闭"
          @click="service.window.close()"
        >
          <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 0l10 10M10 0L0 10" /></svg>
        </button>
      </div>
    </div>
  </header>
</template>

<style>
.titlebar {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  height: var(--titlebar-h);
  padding-inline: var(--space-5) 0;
  border-block-end: var(--hairline) solid var(--titlebar-border);
  background: var(--titlebar-bg);
  color: var(--titlebar-fg);
  font-size: var(--text-sm);
  /* 整条标题栏可拖拽；里面的控件单独放开 */
  app-region: drag;
  user-select: none;
}

.titlebar.is-mac {
  padding-inline-start: 80px;
}

.titlebar__left {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  white-space: nowrap;
}

.titlebar__mark svg {
  width: 14px;
  height: 14px;
  fill: var(--color-text-tertiary);
}

.titlebar__mark .is-accent {
  fill: var(--accent-solid);
}

.titlebar__app {
  color: var(--color-text-secondary);
  font-weight: var(--weight-medium);
}

.titlebar__crumb {
  color: var(--color-text-tertiary);
}

.titlebar__module {
  color: var(--color-text-primary);
  font-weight: var(--weight-medium);
}

.titlebar__center {
  display: flex;
  flex: 1;
  justify-content: center;
  min-width: 0;
}

.titlebar__search {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: min(420px, 100%);
  height: 24px;
  padding-inline: var(--space-4);
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  app-region: no-drag;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.titlebar__search:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text-secondary);
}

.titlebar__search span {
  flex: 1;
  overflow: hidden;
  text-align: start;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.titlebar__search svg {
  width: 13px;
  height: 13px;
}

.titlebar__right {
  display: flex;
  align-items: center;
  gap: 2px;
  app-region: no-drag;
}

.titlebar__controls {
  display: flex;
  margin-inline-start: var(--space-3);
}

.window-control {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--window-control-w);
  height: var(--titlebar-h);
  color: var(--color-text-secondary);
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.window-control svg {
  width: 10px;
  height: 10px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
}

.window-control:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.window-control.is-close:hover {
  background: var(--window-close-hover);
  color: oklch(1 0 0);
}
</style>
