<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDown, ArrowUp, Lock } from '@lucide/vue'
import { isModuleLocked, manifestById } from '@workbench/shell/shell/registry'
import { moveModule, setModuleEnabled } from '@workbench/shell/shell/module-actions'
import { modules } from '@workbench/shell/shell/state'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiSwitch from '@workbench/shell/ui/UiSwitch.vue'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'

const rows = computed(() =>
  modules.value.order
    .map((id) => ({
      manifest: manifestById.value.get(id),
      enabled: !modules.value.disabled.includes(id),
      locked: isModuleLocked(id),
    }))
    .filter((row) => Boolean(row.manifest)),
)

const movable = computed(() => modules.value.order.filter((id) => !isModuleLocked(id)))

function canMove(id: string, direction: -1 | 1): boolean {
  const index = movable.value.indexOf(id as (typeof movable.value)[number])
  const next = index + direction
  return index >= 0 && next >= 0 && next < movable.value.length
}
</script>

<template>
  <SettingsSection
    title="模块"
    hint="被禁用的模块会从导航栏与路由里一起消失，数据保留。概览固定置顶、设置固定置底，其余模块可上下移动。"
  >
    <ul class="module-list">
      <li v-for="row in rows" :key="row.manifest!.id" class="module-row">
        <span class="module-row__icon"
          ><component :is="row.manifest!.icon" aria-hidden="true"
        /></span>
        <span class="module-row__text">
          <span class="module-row__name">{{ row.manifest!.title }}</span>
          <span class="module-row__hint">{{ row.manifest!.id }}</span>
        </span>
        <span v-if="row.locked" class="module-row__lock" aria-label="固定，不可禁用">
          <Lock aria-hidden="true" />
        </span>
        <span class="module-row__move">
          <UiIconButton
            :icon="ArrowUp"
            label="上移"
            size="sm"
            :disabled="row.locked || !canMove(row.manifest!.id, -1)"
            @click="moveModule(row.manifest!.id, -1)"
          />
          <UiIconButton
            :icon="ArrowDown"
            label="下移"
            size="sm"
            :disabled="row.locked || !canMove(row.manifest!.id, 1)"
            @click="moveModule(row.manifest!.id, 1)"
          />
        </span>
        <UiSwitch
          :model-value="row.enabled"
          :label="'启用 ' + row.manifest!.title"
          :disabled="row.locked"
          @update:model-value="(value) => setModuleEnabled(row.manifest!.id, value)"
        />
      </li>
    </ul>
  </SettingsSection>
</template>

<style>
.module-list {
  display: flex;
  flex-direction: column;
  max-width: 720px;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.module-row {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  height: 52px;
  padding-inline: var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-raised);
}

.module-row:last-child {
  border-block-end: 0;
}

.module-row__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  color: var(--color-text-secondary);
}

.module-row__icon svg {
  width: 15px;
  height: 15px;
}

.module-row__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.module-row__name {
  font-size: var(--text-md);
}

.module-row__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.module-row__lock {
  display: inline-flex;
  color: var(--color-text-tertiary);
}

.module-row__lock svg {
  width: 13px;
  height: 13px;
}

.module-row__move {
  display: flex;
  gap: 1px;
}
</style>
