<script setup lang="ts">
import UiEmpty from '@workbench/shell/ui/UiEmpty.vue'
import { Server } from '@lucide/vue'
import ServiceRow from './ServiceRow.vue'
import {
  compileService,
  compiling,
  currentKey,
  grouped,
  running,
  services,
  setCurrent,
  startService,
  stopService,
  toggleSelect,
} from '../state'

function onToggleRun(serviceKey: string, isRunning: boolean): void {
  if (isRunning) void stopService(serviceKey)
  else {
    const svc = services.value.find((candidate) => candidate.serviceKey === serviceKey)
    if (svc) void startService(svc)
  }
}
</script>

<template>
  <div class="svc-sidebar">
    <UiEmpty
      v-if="services.length === 0"
      :icon="Server"
      title="未扫描到服务"
      description="到 设置 → 服务管理 配置 PLM 项目路径，保存后点工具栏刷新"
    />
    <template v-for="group in grouped" :key="group.project">
      <div class="svc-sidebar__group">
        <span class="svc-sidebar__project">{{ group.project || '（未命名项目）' }}</span>
        <span class="svc-sidebar__count">{{ group.items.length }}</span>
      </div>
      <ServiceRow
        v-for="svc in group.items"
        :key="svc.serviceKey"
        :service="svc"
        :current="svc.serviceKey === currentKey"
        :running="running.has(svc.serviceKey)"
        :compiling="compiling.has(svc.serviceKey)"
        @select="setCurrent(svc.serviceKey)"
        @toggle-select="toggleSelect(svc)"
        @toggle-run="onToggleRun(svc.serviceKey, running.has(svc.serviceKey))"
        @compile="void compileService(svc)"
      />
    </template>
  </div>
</template>

<style>
.svc-sidebar {
  display: flex;
  flex-direction: column;
  padding: var(--space-2) var(--space-3) 0;
}
.svc-sidebar__group {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-2) var(--space-1);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
.svc-sidebar__project {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.svc-sidebar__count {
  flex: none;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-bg-sunken);
  font-variant-numeric: tabular-nums;
}
</style>
