<script setup lang="ts">
import { onMounted } from 'vue'
import type { ListeningPort } from '@workbench/contracts/types'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiTable from '@workbench/shell/ui/UiTable.vue'
import type { UiTableColumn } from '@workbench/shell/ui/types'
import { killPort, ports, portsBusy, refreshPorts } from '../state'

const columns: UiTableColumn[] = [
  { key: 'port', label: '端口', width: '88px', align: 'end' },
  { key: 'owner', label: '服务' },
  { key: 'process', label: '进程', width: '200px' },
  { key: 'pid', label: 'PID', width: '88px', align: 'end' },
  { key: 'actions', label: '', width: '80px', copyable: false },
]

/** Windows 的 0 / 4 号进程是系统内核，主进程也会拒绝，界面上先禁掉。 */
function locked(row: ListeningPort): boolean {
  return row.self || row.pid <= 4
}

function killHint(row: ListeningPort): string {
  if (row.self) return '工作台自己的进程，不能关闭'
  if (row.pid <= 4) return 'Windows 系统进程，不能关闭'
  return '结束占用该端口的进程'
}

// 同一进程可监听多个端口，行 key 要带端口
function rowKey(row: ListeningPort): string {
  return row.port + ':' + row.pid
}

onMounted(() => void refreshPorts())
</script>

<template>
  <div class="ports">
    <div class="ports__table">
      <UiTable
        :columns="columns"
        :data="ports"
        :row-key="rowKey"
        :loading="portsBusy && ports.length === 0"
      >
        <template #empty>三个版本的服务都没有在监听</template>
        <template #cell-process="{ row }">{{ row.process || '—' }}</template>
        <template #cell-actions="{ row }">
          <UiButton
            size="sm"
            variant="danger"
            :disabled="locked(row)"
            :title="killHint(row)"
            @click="killPort(row.pid)"
          >
            关闭
          </UiButton>
        </template>
      </UiTable>
    </div>
  </div>
</template>

<style>
.ports {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.ports__table {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-2) var(--page-pad) 0;
}
</style>
