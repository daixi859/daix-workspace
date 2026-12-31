<script setup lang="ts">
import { tab } from '../state'
import ProxySidebar from './ProxySidebar.vue'
import ServicesSidebar from './ServicesSidebar.vue'
</script>

<template>
  <ProxySidebar v-if="tab === 'proxy'" />
  <p v-else-if="tab === 'ports'" class="svc-sidebar__note">
    端口页签只列三个版本（v20 / v11 / v20 后端）的服务端口与占用进程；行尾「关闭」结束该进程（含子进程），工作台自身的进程受保护。
  </p>
  <ServicesSidebar v-else />
</template>

<style>
.svc-sidebar__note {
  padding: var(--space-4) var(--space-5);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  line-height: 1.7;
}
</style>
