<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { isEditableTarget, matchesShortcut } from '@renderer/lib/shortcut'
import { provideActiveModule } from '../active'
import {
  enabledModules,
  inspectorOpen,
  paletteOpen,
  sidebarCollapsed,
  toggleInspector,
  toggleSidebar,
} from '../state'
import InspectorFrame from './InspectorFrame.vue'
import Rail from './Rail.vue'
import SidebarFrame from './SidebarFrame.vue'
import StatusBar from './StatusBar.vue'
import TitleBar from './TitleBar.vue'

const router = useRouter()
const active = provideActiveModule()

const showSidebar = computed(() => !sidebarCollapsed.value && Boolean(active.value?.sidebar))
const showInspector = computed(
  () =>
    inspectorOpen.value &&
    Boolean(active.value?.inspector) &&
    (active.value?.hasInspector?.() ?? true),
)

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return
  if (matchesShortcut(event, 'Mod+K')) {
    event.preventDefault()
    paletteOpen.value = !paletteOpen.value
    return
  }
  if (matchesShortcut(event, 'Mod+B')) {
    event.preventDefault()
    toggleSidebar()
    return
  }
  if (matchesShortcut(event, 'Mod+\\')) {
    event.preventDefault()
    toggleInspector()
    return
  }
  if (matchesShortcut(event, 'Mod+,')) {
    event.preventDefault()
    void router.push('/settings/appearance')
    return
  }
  if (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    /^[1-9]$/.test(event.key)
  ) {
    const id = enabledModules.value[Number(event.key) - 1]
    if (id) {
      event.preventDefault()
      void router.push('/' + id)
    }
    return
  }
  if (isEditableTarget(event.target)) return
  for (const command of active.value?.shortcuts?.() ?? []) {
    if (matchesShortcut(event, command.key)) {
      event.preventDefault()
      command.run()
      return
    }
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="app-shell">
    <TitleBar />
    <div class="app-shell__body">
      <Rail />
      <SidebarFrame v-if="showSidebar" />
      <main class="app-shell__main">
        <RouterView v-if="active" :key="active.id" />
      </main>
      <InspectorFrame v-if="showInspector" />
    </div>
    <StatusBar />
  </div>
</template>

<style>
.app-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: var(--titlebar-h) minmax(0, 1fr) var(--statusbar-h);
  height: 100%;
  overflow: hidden;
  background: var(--color-bg-app);
}

.app-shell__body {
  display: flex;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.app-shell__main {
  position: relative;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  background: var(--page-bg);
}
</style>
