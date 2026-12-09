<script setup lang="ts">
import { PanelRightClose } from '@lucide/vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import { useActiveModule } from '../active'
import { beginResize, inspectorOpen, layout } from '../state'

const active = useActiveModule()
</script>

<template>
  <aside
    class="inspector"
    aria-label="检查器"
    :style="layout.inspectorWidth ? { width: layout.inspectorWidth + 'px' } : undefined"
  >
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
    <div
      class="panel-resizer panel-resizer--start"
      role="separator"
      aria-orientation="vertical"
      aria-label="拖动调整检查器宽度"
      @pointerdown="beginResize('inspector', $event)"
    ></div>
  </aside>
</template>

<style>
.inspector {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: none;
  width: var(--inspector-w);
  min-height: 0;
  border-inline-start: var(--hairline) solid var(--inspector-border);
  background: var(--inspector-bg);
}

.panel-resizer {
  position: absolute;
  inset-block: 0;
  inset-inline-end: -3px;
  width: 7px;
  cursor: col-resize;
  z-index: 1;
}

.panel-resizer--start {
  inset-inline-end: auto;
  inset-inline-start: -3px;
}

.panel-resizer::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-end: 2px;
  width: 2px;
  border-radius: var(--radius-full);
  background: transparent;
}

.panel-resizer--start::after {
  inset-inline-end: auto;
  inset-inline-start: 2px;
}

.panel-resizer:hover::after {
  background: var(--accent-ring);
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
