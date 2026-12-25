<script setup lang="ts">
import { Lock, LockOpen, Network, Plus, Trash2 } from '@lucide/vue'
import { computed } from 'vue'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiEmpty from '@workbench/shell/ui/UiEmpty.vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import {
  addEntry,
  proxyData,
  rebuildHosts,
  removeEntry,
  saveOnEdit,
  toggleLock,
} from '../proxyState'

const lockedCount = computed(() => proxyData.value.entries.filter((entry) => entry.locked).length)
</script>

<template>
  <div class="proxy-entries">
    <div class="proxy-entries__table">
      <div class="proxy-entries__head">
        <span>路由 KEY</span>
        <span>目标 URL</span>
        <span></span>
        <span></span>
      </div>
      <div v-for="(entry, index) in proxyData.entries" :key="index" class="proxy-entries__row">
        <UiInput v-model="entry.key" label="路由 KEY" placeholder="/api/…" @blur="saveOnEdit" />
        <UiInput v-model="entry.value" label="目标 URL" placeholder="http://…" @blur="saveOnEdit" />
        <UiIconButton
          :icon="entry.locked ? Lock : LockOpen"
          :label="entry.locked ? '已锁定（切换主机时不变）' : '未锁定'"
          :active="entry.locked"
          size="sm"
          @click="toggleLock(entry)"
        />
        <UiIconButton :icon="Trash2" label="删除条目" size="sm" @click="removeEntry(index)" />
      </div>
      <UiEmpty
        v-if="proxyData.entries.length === 0"
        :icon="Network"
        title="暂无代理条目"
        description="从项目导入 proxy-url-list-new.json，或逐条添加"
      />
    </div>
    <div class="proxy-entries__foot">
      <span> {{ proxyData.entries.length }} 条 · {{ lockedCount }} 条已锁定 · 自动保存 </span>
      <span class="proxy-entries__spacer"></span>
      <UiButton variant="ghost" size="sm" @click="rebuildHosts">从条目重建主机</UiButton>
      <UiButton variant="ghost" size="sm" :icon="Plus" @click="addEntry">添加条目</UiButton>
    </div>
  </div>
</template>

<style>
.proxy-entries {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.proxy-entries__table {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-2) var(--page-pad) 0;
}
.proxy-entries__head,
.proxy-entries__row {
  display: grid;
  grid-template-columns: minmax(120px, 200px) minmax(0, 1fr) 28px 28px;
  gap: var(--space-4);
  align-items: center;
}
.proxy-entries__head {
  min-height: 30px;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
.proxy-entries__row {
  padding-block: var(--space-1);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}
.proxy-entries__row:last-of-type {
  border-block-end: 0;
}
.proxy-entries__spacer {
  flex: 1;
}
.proxy-entries__foot {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  flex: none;
  min-height: var(--toolbar-h);
  padding-inline: var(--page-pad);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
}
</style>
