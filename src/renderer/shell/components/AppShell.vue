<script setup lang="ts">
import { RouterView } from 'vue-router'
import { provideActiveModule } from '../active'
import Rail from './Rail.vue'
import TitleBar from './TitleBar.vue'

const active = provideActiveModule()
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
