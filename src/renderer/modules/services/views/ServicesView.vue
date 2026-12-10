<script setup lang="ts">
import { Check, Import, Play, RefreshCw, Square } from '@lucide/vue'
import { onMounted } from 'vue'
import UiButton from '@renderer/ui/UiButton.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiSegmented from '@renderer/ui/UiSegmented.vue'
import Content from '@renderer/shell/components/Content.vue'
import LogsPane from '../components/LogsPane.vue'
import ModuleSidebar from '../components/ModuleSidebar.vue'
import ProxyPane from '../components/ProxyPane.vue'
import { initProxy, importFromProjects, syncToProjects } from '../proxyState'
import {
  initServices,
  refresh,
  runningCount,
  selectedCount,
  setTab,
  startSelected,
  stopAll,
  status,
  switchVersion,
  tab,
  version,
} from '../state'

const TAB_OPTIONS = [
  { value: 'logs', label: '日志' },
  { value: 'proxy', label: '代理配置' },
]
const VERSION_OPTIONS = [
  { value: 'v20', label: 'PLM v20' },
  { value: 'v11', label: 'PLM v11' },
]

onMounted(() => {
  void initServices()
  void initProxy()
})

function onTab(value: string): void {
  if (value === 'logs' || value === 'proxy') setTab(value)
}

function onVersion(value: string): void {
  if (value === 'v20' || value === 'v11') void switchVersion(value)
}
</script>

<template>
  <Content class="services" :status="status">
    <template #sidebar><ModuleSidebar /></template>
    <template #toolbar>
      <UiSegmented
        :model-value="tab"
        :options="TAB_OPTIONS"
        label="页签"
        @update:model-value="onTab"
      />
      <template v-if="tab === 'logs'">
        <UiSegmented
          :model-value="version"
          :options="VERSION_OPTIONS"
          label="PLM 版本"
          @update:model-value="onVersion"
        />
        <span class="content__toolbar-spacer"></span>
        <UiIconButton :icon="RefreshCw" label="刷新服务列表" @click="refresh()" />
        <UiButton variant="danger" :icon="Square" :disabled="runningCount === 0" @click="stopAll()">
          停止全部
        </UiButton>
        <UiButton
          variant="primary"
          :icon="Play"
          :disabled="selectedCount === 0"
          @click="startSelected()"
        >
          启动已选 {{ selectedCount }}
        </UiButton>
      </template>
      <template v-else>
        <span class="services__sub">proxy-url-list-new.json · 未锁定条目随所选主机批量切换</span>
        <span class="content__toolbar-spacer"></span>
        <UiButton :icon="Import" @click="importFromProjects()">从项目导入</UiButton>
        <UiButton variant="primary" :icon="Check" @click="syncToProjects()">同步到项目</UiButton>
      </template>
    </template>
    <div class="services__body">
      <LogsPane v-if="tab === 'logs'" />
      <ProxyPane v-else />
    </div>
  </Content>
</template>

<style>
.services__sub {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  white-space: nowrap;
}
.services__body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
</style>
