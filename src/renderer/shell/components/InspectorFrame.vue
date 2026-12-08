<script setup lang="ts">
import { PanelRightClose } from '@lucide/vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import { useActiveModule } from '../active'
import { inspectorOpen } from '../state'

const active = useActiveModule()
</script>

<template>
  <aside class="inspector" aria-label="检查器">
    <header class="inspector__head">
      <h2 class="inspector__title">{{ active?.inspectorTitle?.() ?? '详情' }}</h2>
      <UiIconButton
        :icon="PanelRightClose"
        label="收起检查器"
        size="sm"
        @click="inspectorOpen = false"
      />
    </header>
    <div class="inspector__body">
      <component :is="active?.inspector" v-if="active?.inspector" />
    </div>
  </aside>
</template>

<style>
.inspector {
  display: flex;
  flex-direction: column;
  flex: none;
  width: var(--inspector-w);
  min-height: 0;
  border-inline-start: var(--hairline) solid var(--inspector-border);
  background: var(--inspector-bg);
}

.inspector__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex: none;
  height: var(--toolbar-h);
  padding-inline: var(--panel-pad) var(--space-4);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.inspector__title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.inspector__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
</style>
