<script setup lang="ts">
import { PanelLeftClose } from '@lucide/vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import { useActiveModule } from '../active'
import { sidebarCollapsed } from '../state'

const active = useActiveModule()
</script>

<template>
  <aside class="sidebar" aria-label="模块侧边栏">
    <header class="sidebar__head">
      <h2 class="sidebar__title">{{ active?.title }}</h2>
      <UiIconButton
        :icon="PanelLeftClose"
        label="收起模块侧边栏"
        size="sm"
        @click="sidebarCollapsed = true"
      />
    </header>
    <div class="sidebar__body">
      <component :is="active?.sidebar" v-if="active?.sidebar" />
    </div>
  </aside>
</template>

<style>
.sidebar {
  display: flex;
  flex-direction: column;
  flex: none;
  width: var(--sidebar-w);
  min-height: 0;
  border-inline-end: var(--hairline) solid var(--sidebar-border);
  background: var(--sidebar-bg);
}

.sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  height: var(--toolbar-h);
  padding-inline: var(--panel-pad) var(--space-4);
}

.sidebar__title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.sidebar__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding-block-end: var(--space-5);
}
</style>
