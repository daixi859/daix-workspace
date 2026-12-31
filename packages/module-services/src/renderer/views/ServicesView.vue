<script setup lang="ts">
import { Check, Import, Play, RefreshCw, Square } from '@lucide/vue'
import { onMounted } from 'vue'
import {
  PLM_VERSIONS,
  SERVICES_TABS,
  type PlmVersion,
  type ServicesTab,
} from '@workbench/contracts/types'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiSegmented from '@workbench/shell/ui/UiSegmented.vue'
import UiSwitch from '@workbench/shell/ui/UiSwitch.vue'
import Content from '@workbench/shell/shell/components/Content.vue'
import LogsPane from '../components/LogsPane.vue'
import ModuleSidebar from '../components/ModuleSidebar.vue'
import PortsPane from '../components/PortsPane.vue'
import ProxyPane from '../components/ProxyPane.vue'
import { initProxy, importFromProjects, syncToProjects } from '../proxyState'
import {
  initServices,
  nginxBusy,
  nginxRunning,
  ports,
  portsBusy,
  refresh,
  refreshPorts,
  runningCount,
  selectedCount,
  setTab,
  startSelected,
  stopAll,
  status,
  switchVersion,
  tab,
  toggleNginx,
  version,
} from '../state'

const TAB_OPTIONS = [
  { value: 'logs', label: '日志' },
  { value: 'proxy', label: '代理配置' },
  { value: 'ports', label: '端口' },
]
const VERSION_OPTIONS = [
  { value: 'v20', label: 'PLM v20' },
  { value: 'v11', label: 'PLM v11' },
  { value: 'v20-backend', label: 'v20 后端' },
]

onMounted(() => {
  void initServices()
  void initProxy()
})

function onTab(value: string): void {
  if (isServicesTab(value)) setTab(value)
}

function isServicesTab(value: string): value is ServicesTab {
  return (SERVICES_TABS as readonly string[]).includes(value)
}

function onVersion(value: string): void {
  if (isPlmVersion(value)) void switchVersion(value)
}

function isPlmVersion(value: string): value is PlmVersion {
  return (PLM_VERSIONS as readonly string[]).includes(value)
}

function onNginx(value: boolean): void {
  void toggleNginx(value)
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
        <label
          v-if="version === 'v20-backend'"
          class="services__nginx"
          title="启动 / 停止本地 nginx（9000 端口后端映射）"
        >
          Nginx
          <UiSwitch
            :model-value="nginxRunning"
            label="Nginx"
            :disabled="nginxBusy"
            @update:model-value="onNginx"
          />
        </label>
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
      <template v-else-if="tab === 'ports'">
        <span class="services__sub">关闭 = 结束占用该端口的进程（含子进程）</span>
        <span class="content__toolbar-spacer"></span>
        <span class="services__sub">{{ ports.length }} 个服务端口</span>
        <UiIconButton
          :icon="RefreshCw"
          label="刷新端口列表"
          :disabled="portsBusy"
          @click="refreshPorts()"
        />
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
      <PortsPane v-else-if="tab === 'ports'" />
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
.services__nginx {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  white-space: nowrap;
  cursor: pointer;
}
.services__body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
</style>
