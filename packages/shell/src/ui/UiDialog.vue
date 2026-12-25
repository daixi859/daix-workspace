<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { X } from '@lucide/vue'
import UiIconButton from './UiIconButton.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    description?: string
    size?: 'sm' | 'md' | 'lg'
    dismissable?: boolean
  }>(),
  { size: 'md', dismissable: true },
)

const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const el = ref<HTMLDialogElement>()

/** 把 open 同步到原生 dialog；挂载前 el 还是空，会静默跳过。 */
function syncOpen(): void {
  const dialog = el.value
  if (!dialog) return
  if (props.open && !dialog.open) dialog.showModal()
  else if (!props.open && dialog.open) dialog.close()
}

watch(() => props.open, syncOpen, { immediate: true, flush: 'post' })
// open 初始就是 true 时那次 watch 跑在挂载前，这里补一次，否则弹窗永远不 show
onMounted(syncOpen)

onBeforeUnmount(() => {
  if (el.value?.open) el.value.close()
})
</script>

<template>
  <dialog
    ref="el"
    class="ui-dialog"
    :class="'is-' + size"
    :closedby="dismissable ? 'any' : 'closerequest'"
    @close="emit('update:open', false)"
  >
    <header class="ui-dialog__head">
      <div class="ui-dialog__heading">
        <h2 class="ui-dialog__title">{{ title }}</h2>
        <p v-if="description" class="ui-dialog__description">{{ description }}</p>
      </div>
      <UiIconButton :icon="X" label="关闭" size="sm" @click="emit('update:open', false)" />
    </header>
    <div class="ui-dialog__body"><slot /></div>
    <footer v-if="$slots.footer" class="ui-dialog__foot"><slot name="footer" /></footer>
  </dialog>
</template>

<style>
.ui-dialog {
  width: min(var(--dialog-w), calc(100vw - 48px));
  max-height: calc(100vh - 64px);
  margin: auto;
  padding: 0;
  border: var(--hairline) solid var(--dialog-border);
  border-radius: var(--dialog-radius);
  background: var(--dialog-bg);
  color: var(--color-text-primary);
  box-shadow: var(--dialog-shadow);
  overflow: hidden;
  opacity: 0;
  translate: 0 8px;
  transition:
    opacity var(--duration-base) var(--ease-out),
    translate var(--duration-base) var(--ease-out),
    overlay var(--duration-base) allow-discrete,
    display var(--duration-base) allow-discrete;
}

.ui-dialog.is-sm {
  --dialog-w: 380px;
}

.ui-dialog.is-lg {
  --dialog-w: 640px;
}

.ui-dialog[open] {
  opacity: 1;
  translate: 0 0;
}

@starting-style {
  .ui-dialog[open] {
    opacity: 0;
    translate: 0 8px;
  }
}

.ui-dialog::backdrop {
  background: var(--color-bg-backdrop);
  opacity: 0;
  overflow: hidden;
  overscroll-behavior: contain;
  transition:
    opacity var(--duration-base) var(--ease-out),
    overlay var(--duration-base) allow-discrete,
    display var(--duration-base) allow-discrete;
}

.ui-dialog[open]::backdrop {
  opacity: 1;
}

@starting-style {
  .ui-dialog[open]::backdrop {
    opacity: 0;
  }
}

.ui-dialog:modal {
  overscroll-behavior: contain;
}

.ui-dialog__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--dialog-pad) var(--dialog-pad) var(--space-5);
}

.ui-dialog__title {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
}

.ui-dialog__description {
  margin-block-start: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.ui-dialog__body {
  padding: 0 var(--dialog-pad) var(--dialog-pad);
  overflow: auto;
}

.ui-dialog__foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-4);
  padding: var(--space-5) var(--dialog-pad);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-panel);
}
</style>
