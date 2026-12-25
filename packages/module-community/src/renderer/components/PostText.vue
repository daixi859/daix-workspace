<script setup lang="ts">
import { computed } from 'vue'
import { service } from '@workbench/shell/data/service'

/** ASCII 字符集的链接：遇到空白或中文自动截断。 */
const URL_PATTERN = /(https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+)/g

const props = defineProps<{ text: string }>()

/** 按链接切段：奇数段是链接地址，偶数段是普通文字。 */
const segments = computed(() => props.text.split(new RegExp('(' + URL_PATTERN.source + ')', 'g')))

function open(url: string): void {
  // 外链只放行 https；归档里的 http 地址统一升级
  void service.app.openExternal(url.replace(/^http:\/\//i, 'https://'))
}
</script>

<template>
  <span class="post-text">
    <template v-for="(segment, index) in segments" :key="index">
      <a v-if="index % 2 === 1" :href="segment" @click.prevent.stop="open(segment)">{{
        segment
      }}</a>
      <template v-else>{{ segment }}</template>
    </template>
  </span>
</template>

<style>
.post-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.post-text a,
.rich a {
  color: var(--accent-text);
  text-decoration: underline;
  text-underline-offset: 2px;
}
</style>
