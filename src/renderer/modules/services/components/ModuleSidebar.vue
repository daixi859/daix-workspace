<script setup lang="ts">
import { tab } from '../state'
import ProxySidebar from './ProxySidebar.vue'
import ServicesSidebar from './ServicesSidebar.vue'
</script>

<template>
  <ProxySidebar v-if="tab === 'proxy'" />
  <ServicesSidebar v-else />
</template>
