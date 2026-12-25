<script setup lang="ts">
import { Hammer } from '@lucide/vue'
import UiCheckbox from '@workbench/shell/ui/UiCheckbox.vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiSwitch from '@workbench/shell/ui/UiSwitch.vue'
import type { Service } from '@workbench/contracts/types'

defineProps<{ service: Service; current: boolean; running: boolean; compiling: boolean }>()

const emit = defineEmits<{ select: []; toggleSelect: []; toggleRun: []; compile: [] }>()
</script>

<template>
  <div class="svc-row" :class="{ 'is-current': current }" @click="emit('select')">
    <span class="svc-row__led" :class="{ 'is-on': running }" aria-hidden="true"></span>
    <UiCheckbox
      :model-value="service.selected"
      :label="'勾选 ' + service.name + ' 以便批量启动'"
      @click.stop
      @update:model-value="emit('toggleSelect')"
    />
    <span class="svc-row__name" :title="service.name + ' · ' + service.cmd">{{
      service.name
    }}</span>
    <span v-if="service.isDuplicate" class="svc-row__dup">重名</span>
    <span v-if="service.port" class="svc-row__port">{{ ':' + service.port }}</span>
    <UiIconButton
      v-if="service.compileCmd"
      :icon="Hammer"
      :label="'编译 ' + service.name"
      :title="service.compileCmd"
      :loading="compiling"
      :disabled="running || compiling"
      size="sm"
      @click.stop="emit('compile')"
    />
    <UiSwitch
      :model-value="running"
      :label="(running ? '停止 ' : '启动 ') + service.name"
      :disabled="compiling"
      @update:model-value="emit('toggleRun')"
    />
  </div>
</template>

<style>
/* 服务行：LED + 批量勾选 + 名称 + 重名标 + 端口 + 启停开关 */
.svc-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--row-h);
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.svc-row:hover {
  background: var(--color-bg-hover);
}
.svc-row.is-current {
  background: var(--color-bg-selected);
}
.svc-row__led {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--color-text-tertiary);
  opacity: 0.5;
}
.svc-row__led.is-on {
  background: var(--color-success);
  opacity: 1;
}
.svc-row__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}
.svc-row.is-current .svc-row__name {
  color: var(--color-text-primary);
  font-weight: var(--weight-medium);
}
.svc-row__dup {
  flex: none;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--tag-red-soft);
  color: var(--tag-red-text);
  font-size: var(--text-xs);
  line-height: 1.5;
}
.svc-row__port {
  flex: none;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-tertiary);
  font-variant-numeric: tabular-nums;
}
</style>
