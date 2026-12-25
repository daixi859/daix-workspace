<script setup lang="ts">
defineProps<{ title?: string; width?: number | null }>()
const emit = defineEmits<{ resize: [event: PointerEvent] }>()
</script>

<template>
  <aside
    class="sidebar"
    aria-label="模块侧边栏"
    :style="width ? { width: width + 'px' } : undefined"
  >
    <header class="sidebar__head">
      <h2 class="sidebar__title">{{ title }}</h2>
    </header>
    <div class="sidebar__body">
      <slot />
    </div>
    <div
      class="panel-resizer"
      role="separator"
      aria-orientation="vertical"
      aria-label="拖动调整侧边栏宽度"
      @pointerdown="emit('resize', $event)"
    ></div>
  </aside>
</template>

<style>
.sidebar {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: none;
  width: var(--sidebar-w);
  min-height: 0;
  border-inline-end: var(--hairline) solid var(--sidebar-border);
  background: var(--sidebar-bg);
}

.panel-resizer {
  position: absolute;
  inset-block: 0;
  inset-inline-end: -3px;
  width: 7px;
  cursor: col-resize;
  z-index: 1;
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

.panel-resizer:hover::after {
  background: var(--accent-ring);
}

.sidebar__head {
  display: flex;
  align-items: center;
  flex: none;
  height: var(--toolbar-h);
  padding-inline: var(--panel-pad);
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
