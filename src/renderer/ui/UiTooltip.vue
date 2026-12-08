<script setup lang="ts">
import { onBeforeUnmount, ref, useId } from 'vue'

const props = withDefaults(
  defineProps<{ label: string; shortcut?: string; side?: 'top' | 'right' | 'bottom' | 'left' }>(),
  { side: 'top' },
)

const uid = useId()
const anchor = '--tt-' + uid
const tip = ref<HTMLElement>()
let timer: number | undefined

function show(delay: number): void {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    if (!tip.value || tip.value.matches(':popover-open')) return
    tip.value.showPopover()
  }, delay)
}

function hide(): void {
  window.clearTimeout(timer)
  if (tip.value?.matches(':popover-open')) tip.value.hidePopover()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') hide()
}

onBeforeUnmount(hide)
</script>

<template>
  <span
    class="ui-tooltip"
    :data-side="side"
    :style="{ '--tt-anchor': anchor }"
    @mouseenter="show(350)"
    @mouseleave="hide"
    @focusin="show(150)"
    @focusout="hide"
    @keydown="onKeydown"
  >
    <slot />
    <span
      :id="'tt-' + uid"
      ref="tip"
      class="ui-tooltip__tip"
      popover="manual"
      :style="{ positionAnchor: anchor }"
    >
      {{ label }}
      <kbd v-if="shortcut" class="ui-tooltip__kbd">{{ shortcut }}</kbd>
    </span>
  </span>
</template>

<style>
.ui-tooltip {
  display: inline-flex;
}

.ui-tooltip > :not(.ui-tooltip__tip) {
  anchor-name: var(--tt-anchor);
}

.ui-tooltip__tip {
  position: fixed;
  inset: auto;
  margin: 0;
  padding: 3px 7px;
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--tooltip-radius);
  background: var(--tooltip-bg);
  color: var(--tooltip-fg);
  font-size: var(--tooltip-font);
  line-height: 1.4;
  white-space: nowrap;
  pointer-events: none;
  position-anchor: var(--tt-anchor);
  position-area: block-start center;
  position-try-fallbacks: flip-block;
  margin-block: 6px;
  opacity: 0;
  transition:
    opacity var(--duration-fast) var(--ease-out),
    overlay var(--duration-fast) allow-discrete,
    display var(--duration-fast) allow-discrete;
}

.ui-tooltip[data-side='right'] .ui-tooltip__tip {
  position-area: inline-end center;
  position-try-fallbacks: flip-inline;
  margin-block: 0;
  margin-inline: 6px;
}

.ui-tooltip[data-side='bottom'] .ui-tooltip__tip {
  position-area: block-end center;
  margin-block: 6px;
}

.ui-tooltip[data-side='left'] .ui-tooltip__tip {
  position-area: inline-start center;
  position-try-fallbacks: flip-inline;
  margin-block: 0;
  margin-inline: 6px;
}

.ui-tooltip__tip:popover-open {
  opacity: 1;
}

@starting-style {
  .ui-tooltip__tip:popover-open {
    opacity: 0;
  }
}

.ui-tooltip__kbd {
  margin-inline-start: 6px;
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  opacity: 0.7;
}
</style>
