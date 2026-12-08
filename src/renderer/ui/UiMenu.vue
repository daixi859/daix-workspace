<script setup lang="ts">
import { computed, provide, ref, useId } from 'vue'
import { menuKey } from './keys'

const props = withDefaults(
  defineProps<{ align?: 'start' | 'end'; side?: 'bottom' | 'top'; matchWidth?: boolean }>(),
  { align: 'start', side: 'bottom', matchWidth: false },
)

const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const uid = useId()
const contentId = 'menu-' + uid
const anchor = '--menu-' + uid
const root = ref<HTMLElement>()
const content = ref<HTMLElement>()
const isOpen = ref(false)

const triggerAttrs = computed(() => ({
  commandfor: contentId,
  command: 'toggle-popover',
  type: 'button' as const,
}))

function items(): HTMLElement[] {
  if (!content.value) return []
  return Array.from(content.value.querySelectorAll<HTMLElement>('.ui-menu-item:not(:disabled)'))
}

function trigger(): HTMLElement | null {
  return root.value?.querySelector<HTMLElement>('[commandfor]') ?? null
}

function focusItem(index: number): void {
  const list = items()
  if (!list.length) return
  list[(index + list.length) % list.length]?.focus()
}

function onToggle(event: Event): void {
  isOpen.value = (event as ToggleEvent).newState === 'open'
  emit('update:open', isOpen.value)
  if (!isOpen.value) return
  // 打开后把焦点移进菜单：优先落在已选中的项上
  requestAnimationFrame(() => {
    const checked = content.value?.querySelector<HTMLElement>(
      '.ui-menu-item[aria-checked="true"]:not(:disabled)',
    )
    ;(checked ?? items()[0])?.focus()
  })
}

function close(): void {
  const el = content.value
  if (!el?.matches(':popover-open')) return
  const hadFocus = el.contains(document.activeElement)
  el.hidePopover()
  if (hadFocus) trigger()?.focus()
}

function onKeydown(event: KeyboardEvent): void {
  if (!isOpen.value) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      trigger()?.click()
    }
    return
  }
  const list = items()
  const index = list.indexOf(document.activeElement as HTMLElement)
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      focusItem(index + 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      focusItem(index <= 0 ? list.length - 1 : index - 1)
      break
    case 'Home':
      event.preventDefault()
      focusItem(0)
      break
    case 'End':
      event.preventDefault()
      focusItem(list.length - 1)
      break
    case 'Tab':
      // Tab 直接离开菜单，不逐项走
      close()
      break
  }
}

provide(menuKey, { close })
</script>

<template>
  <div ref="root" class="ui-menu" :style="{ '--menu-anchor': anchor }" @keydown="onKeydown">
    <slot name="trigger" :trigger="triggerAttrs" :open="isOpen" />
    <div
      :id="contentId"
      ref="content"
      class="ui-menu__content"
      :class="{ 'is-match-width': matchWidth }"
      popover="auto"
      :data-align="align"
      :data-side="side"
      :style="{ positionAnchor: anchor }"
      @toggle="onToggle"
    >
      <slot :close="close" />
    </div>
  </div>
</template>

<style>
.ui-menu {
  display: contents;
}

.ui-menu [commandfor] {
  anchor-name: var(--menu-anchor);
}

.ui-menu__content {
  position: fixed;
  inset: auto;
  margin: 0;
  margin-block-start: 4px;
  padding: var(--menu-pad);
  border: var(--hairline) solid var(--menu-border);
  border-radius: var(--menu-radius);
  background: var(--menu-bg);
  box-shadow: var(--menu-shadow);
  color: var(--menu-item-fg);
  min-inline-size: 168px;
  max-inline-size: 320px;
  max-block-size: min(60vh, 440px);
  overflow: auto;
  position-anchor: var(--menu-anchor);
  position-area: block-end span-inline-end;
  position-try-fallbacks:
    flip-block,
    flip-inline,
    flip-block flip-inline;
  opacity: 0;
  translate: 0 -4px;
  transition:
    opacity var(--duration-fast) var(--ease-out),
    translate var(--duration-fast) var(--ease-out),
    overlay var(--duration-fast) allow-discrete,
    display var(--duration-fast) allow-discrete;
}

.ui-menu__content.is-match-width {
  min-inline-size: max(anchor-size(width), 168px);
}

.ui-menu__content[data-align='end'] {
  position-area: block-end span-inline-start;
}

.ui-menu__content[data-side='top'] {
  position-area: block-start span-inline-end;
  margin-block: 0 4px;
}

.ui-menu__content[data-side='top'][data-align='end'] {
  position-area: block-start span-inline-start;
}

.ui-menu__content:popover-open {
  opacity: 1;
  translate: 0 0;
}

@starting-style {
  .ui-menu__content:popover-open {
    opacity: 0;
    translate: 0 -4px;
  }
}

.ui-menu__label {
  padding: 6px var(--menu-item-px) 4px;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}

.ui-menu__separator {
  height: var(--hairline);
  margin: 4px 0;
  background: var(--menu-separator);
}
</style>
