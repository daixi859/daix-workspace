<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { isEditableTarget, matchesShortcut } from '@renderer/lib/shortcut'
import { provideActiveModule } from '../active'
import { enabledModules } from '../state'
import Rail from './Rail.vue'
import TitleBar from './TitleBar.vue'

const router = useRouter()
const active = provideActiveModule()

function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return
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
  // 功能键（如 F5 拉取）在输入框里也生效；其余模块快捷键让位给打字
  if (isEditableTarget(event.target) && !/^F\d{1,2}$/.test(event.key)) return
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
      <RouterView v-if="active" :key="active.id" />
    </div>
  </div>
</template>

<style>
.app-shell {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: var(--titlebar-h) minmax(0, 1fr);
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
</style>
