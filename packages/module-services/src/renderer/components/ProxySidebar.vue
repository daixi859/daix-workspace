<script setup lang="ts">
import { Globe, Plus, Trash2 } from '@lucide/vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiListRow from '@workbench/shell/ui/UiListRow.vue'
import UiEmpty from '@workbench/shell/ui/UiEmpty.vue'
import { addHost, addingHost, applyHost, proxyData, removeHost } from '../proxyState'

function onAdd(): void {
  addHost()
}
</script>

<template>
  <div class="proxy-hosts">
    <div class="proxy-hosts__tools">
      <UiInput
        v-model="addingHost"
        placeholder="http://host:port"
        label="添加主机"
        @enter="onAdd"
        @blur="onAdd"
      />
      <UiIconButton :icon="Plus" label="添加主机" size="sm" @click="onAdd" />
    </div>
    <UiEmpty
      v-if="proxyData.hosts.length === 0"
      :icon="Globe"
      title="还没有主机"
      description="添加源主机，或直接从项目导入条目后自动生成"
    />
    <UiListRow
      v-for="(host, index) in proxyData.hosts"
      :key="host"
      :active="index === proxyData.selectedHostIndex"
      @click="applyHost(index)"
    >
      <template #prefix><Globe class="proxy-hosts__icon" aria-hidden="true" /></template>
      {{ host }}
      <template #trailing>
        <UiIconButton
          :icon="Trash2"
          :label="'删除主机 ' + host"
          size="sm"
          @click.stop="removeHost(index)"
        />
      </template>
    </UiListRow>
    <p class="proxy-hosts__note">
      点击主机 = 未锁定条目的源统一替换为该主机；锁定条目不受影响。配置自动保存。
    </p>
  </div>
</template>

<style>
.proxy-hosts {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3) 0;
}
.proxy-hosts__tools {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}
.proxy-hosts__tools > :first-child {
  flex: 1;
  min-width: 0;
}
.proxy-hosts__icon {
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary);
}
.proxy-hosts__note {
  margin-block-start: var(--space-4);
  padding: var(--space-4) var(--space-2) 0;
  border-block-start: var(--hairline) solid var(--color-border-subtle);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  line-height: 1.7;
}
</style>
