<script setup lang="ts">
/**
 * 模块页的公共骨架：左右栏 + 工具栏 + 主视图 + 状态栏。
 * 左右栏内容与状态条目由模块用插槽/props 提供；面板状态在
 * shell/panel-state.ts 按模块维护，并持久化到 localStorage。
 */
import { computed, onBeforeUnmount, onMounted, useSlots } from 'vue'
import { PanelLeft, PanelRight } from '@lucide/vue'
import { matchesShortcut } from '@renderer/lib/shortcut'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import { useActiveModule } from '../active'
import { usePanels } from '../panel-state'
import type { StatusItem } from '../types'
import InspectorFrame from './InspectorFrame.vue'
import SidebarFrame from './SidebarFrame.vue'
import StatusBar from './StatusBar.vue'

const props = withDefaults(
  defineProps<{
    /** 工具栏标题；页面没有标题时省略，工具栏直接放模块自己的内容 */
    title?: string
    /** 检查器标题，默认「详情」 */
    inspectorTitle?: string
    /** 检查器是否可用（模块自己判断有没有选中项） */
    inspector?: boolean
    /** 状态栏条目；为空则不渲染状态栏 */
    status?: StatusItem[]
  }>(),
  { inspector: true, status: () => [] },
)

const active = useActiveModule()
const slots = useSlots()
// 视图按模块挂载，卸载时路由可能已经指向下一个模块；Id 在 setup 时固定下来，
// 否则卸载时保存会把本模块的宽度/开合写到下一个模块名下。
const moduleId = active.value?.id ?? 'shell'
const panels = usePanels(moduleId)

const hasSidebar = computed(() => Boolean(slots.sidebar))
const hasInspector = computed(() => Boolean(slots.inspector) && props.inspector)
const showSidebar = computed(() => hasSidebar.value && panels.state.sidebarOpen)
const showInspector = computed(() => hasInspector.value && panels.state.inspectorOpen)

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return
  if (hasSidebar.value && matchesShortcut(event, 'Mod+B')) {
    event.preventDefault()
    panels.toggleSidebar()
    return
  }
  if (hasInspector.value && matchesShortcut(event, 'Mod+\\')) {
    event.preventDefault()
    panels.toggleInspector()
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  panels.persist()
})
</script>

<template>
  <div class="shell__body">
    <SidebarFrame
      v-if="showSidebar"
      :title="active?.title"
      :width="panels.state.sidebarWidth"
      @resize="panels.beginResize('sidebar', $event)"
    >
      <slot name="sidebar" />
    </SidebarFrame>

    <main class="app-shell__main">
      <div class="content__toolbar">
        <UiIconButton
          v-if="hasSidebar"
          :icon="PanelLeft"
          :label="panels.state.sidebarOpen ? '收起模块侧边栏' : '展开模块侧边栏'"
          :active="panels.state.sidebarOpen"
          size="sm"
          @click="panels.toggleSidebar()"
        />
        <h1 v-if="title" class="content__title">{{ title }}</h1>
        <div class="content__toolbar-main"><slot name="toolbar" /></div>
        <UiIconButton
          v-if="hasInspector"
          :icon="PanelRight"
          :label="panels.state.inspectorOpen ? '收起检查器' : '展开检查器'"
          :active="panels.state.inspectorOpen"
          size="sm"
          @click="panels.toggleInspector()"
        />
      </div>
      <div class="content__view"><slot /></div>
    </main>

    <InspectorFrame
      v-if="showInspector"
      :title="inspectorTitle ?? '详情'"
      :width="panels.state.inspectorWidth"
      @resize="panels.beginResize('inspector', $event)"
    >
      <slot name="inspector" />
    </InspectorFrame>

    <StatusBar :items="props.status" :label="active?.title" />
  </div>
</template>

<style>
.shell__body {
  display: grid;
  flex: 1;
  min-width: 0;
  min-height: 0;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-rows: minmax(0, 1fr) auto;
  overflow: hidden;
}

.shell__body > .sidebar {
  grid-column: 1;
  grid-row: 1;
}

.shell__body > .inspector {
  grid-column: 3;
  grid-row: 1;
}

.shell__body > .statusbar {
  grid-column: 1 / -1;
  grid-row: 2;
}

.app-shell__main {
  display: flex;
  flex-direction: column;
  grid-column: 2;
  grid-row: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--page-bg);
}

.content__toolbar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex: none;
  min-height: var(--toolbar-h);
  padding-inline: var(--page-pad);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.content__title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
  white-space: nowrap;
}

.content__toolbar-main {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex: 1;
  min-width: 0;
}

.content__toolbar-spacer {
  flex: 1;
  min-width: var(--space-4);
}

.content__view {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
</style>
