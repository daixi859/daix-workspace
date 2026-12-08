<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { formatShortcut } from '@renderer/lib/shortcut'
import UiTooltip from '@renderer/ui/UiTooltip.vue'
import { useActiveModule } from '../active'
import { manifestById } from '../registry'
import { enabledModules } from '../state'

const router = useRouter()
const active = useActiveModule()

const items = computed(() =>
  enabledModules.value
    .map((id, index) => ({ manifest: manifestById.get(id), index }))
    .filter((item): item is { manifest: NonNullable<typeof item.manifest>; index: number } =>
      Boolean(item.manifest),
    ),
)

const primary = computed(() => items.value.filter((item) => item.manifest.id !== 'settings'))
const pinned = computed(() => items.value.filter((item) => item.manifest.id === 'settings'))

function go(id: string): void {
  void router.push('/' + id)
}
</script>

<template>
  <nav class="rail" aria-label="模块">
    <UiTooltip
      v-for="item in primary"
      :key="item.manifest.id"
      :label="item.manifest.title"
      :shortcut="formatShortcut('Mod+' + (item.index + 1))"
      side="right"
    >
      <button
        type="button"
        class="rail__item"
        :class="{ 'is-active': item.manifest.id === active?.id }"
        :aria-label="item.manifest.title"
        :aria-current="item.manifest.id === active?.id ? 'page' : undefined"
        @click="go(item.manifest.id)"
      >
        <component :is="item.manifest.icon" aria-hidden="true" />
      </button>
    </UiTooltip>
    <span class="rail__spacer" />
    <UiTooltip
      v-for="item in pinned"
      :key="item.manifest.id"
      :label="item.manifest.title"
      :shortcut="formatShortcut('Mod+' + (item.index + 1))"
      side="right"
    >
      <button
        type="button"
        class="rail__item"
        :class="{ 'is-active': item.manifest.id === active?.id }"
        :aria-label="item.manifest.title"
        :aria-current="item.manifest.id === active?.id ? 'page' : undefined"
        @click="go(item.manifest.id)"
      >
        <component :is="item.manifest.icon" aria-hidden="true" />
      </button>
    </UiTooltip>
  </nav>
</template>

<style>
.rail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  flex: none;
  width: var(--rail-w);
  padding-block: var(--space-4);
  border-inline-end: var(--hairline) solid var(--rail-border);
  background: var(--rail-bg);
}

.rail__item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--rail-item);
  height: var(--rail-item);
  border-radius: var(--radius-md);
  color: var(--color-text-tertiary);
  transition:
    background-color var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.rail__item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.rail__item.is-active {
  background: var(--rail-active-bg);
  color: var(--rail-active-fg);
}

.rail__item.is-active::before {
  content: '';
  position: absolute;
  inset-inline-start: -8px;
  inset-block: 8px;
  width: 2px;
  border-radius: 1px;
  background: var(--accent-solid);
}

.rail__item svg {
  width: 18px;
  height: 18px;
  stroke-width: 1.75;
}

.rail__spacer {
  flex: 1;
}
</style>
