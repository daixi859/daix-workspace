<script setup lang="ts">
import { Eraser } from '@lucide/vue'
import { nextTick, ref, watch } from 'vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiSwitch from '@workbench/shell/ui/UiSwitch.vue'
import UiTag from '@workbench/shell/ui/UiTag.vue'
import { clearCurrentLogs, compiling, currentKey, currentLogs, currentService, running } from '../state'

const body = ref<HTMLElement>()
const autoscroll = ref(true)

async function scrollToEnd(): Promise<void> {
  await nextTick()
  const el = body.value
  if (el) el.scrollTop = el.scrollHeight
}
watch(
  () => currentLogs.value.length,
  () => {
    if (autoscroll.value) void scrollToEnd()
  },
)
watch(currentKey, () => void scrollToEnd())
</script>

<template>
  <div class="svc-log">
    <div class="svc-log__bar">
      <span class="svc-log__name">{{ currentService?.name ?? '—' }}</span>
      <span v-if="currentService" class="svc-log__cmd"
        >{{ currentService.project }} · {{ currentService.cmd }}</span
      >
      <UiTag v-if="currentService && compiling.has(currentService.serviceKey)" color="blue"
        >编译中</UiTag
      >
      <UiTag v-else-if="currentService && running.has(currentService.serviceKey)" color="green"
        >运行中</UiTag
      >
      <UiTag v-else-if="currentService" color="red">已停止</UiTag>
      <span class="svc-log__spacer"></span>
      <label class="svc-log__scroll">
        自动滚动
        <UiSwitch v-model="autoscroll" label="自动滚动" />
      </label>
      <UiIconButton :icon="Eraser" label="清空日志" size="sm" @click="clearCurrentLogs" />
    </div>
    <div ref="body" class="svc-log__body">
      <p v-if="currentLogs.length === 0" class="svc-log__empty">
        {{ currentService ? '暂无日志 — 打开行尾开关启动服务' : '选择或启动一个服务查看日志' }}
      </p>
      <div v-for="(line, index) in currentLogs" :key="index" class="svc-log__line">
        <span
          v-for="(segment, segmentIndex) in line.segments"
          :key="segmentIndex"
          class="svc-log__text"
          :class="segment.className"
          :style="segment.style"
          >{{ segment.text }}</span
        >
      </div>
    </div>
  </div>
</template>

<style>
.svc-log {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.svc-log__bar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex: none;
  min-height: var(--toolbar-h);
  padding-inline: var(--page-pad);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}
.svc-log__name {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
.svc-log__cmd {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-tertiary);
}
.svc-log__spacer {
  flex: 1;
}
.svc-log__scroll {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  cursor: pointer;
}
.svc-log__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-block: var(--space-3);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  line-height: 1.8;
}
.svc-log__empty {
  padding-inline: var(--page-pad);
  color: var(--color-text-tertiary);
  font-family: var(--font-sans);
}
.svc-log__line {
  padding-inline: var(--page-pad);
}
.svc-log__line:hover {
  background: var(--color-bg-hover);
}
.svc-log__text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: var(--color-text-secondary);
}

/* ANSI SGR：16 色走 --ansi-* 语义变量（亮暗各一套），其余用内联色 */
.svc-log__text.ansi-bold {
  font-weight: var(--weight-semibold);
}
.svc-log__text.ansi-dim {
  opacity: 0.65;
}
.svc-log__text.ansi-underline {
  text-decoration: underline;
}
.svc-log__text.ansi-fg-0 {
  color: var(--ansi-0);
}
.svc-log__text.ansi-fg-1 {
  color: var(--ansi-1);
}
.svc-log__text.ansi-fg-2 {
  color: var(--ansi-2);
}
.svc-log__text.ansi-fg-3 {
  color: var(--ansi-3);
}
.svc-log__text.ansi-fg-4 {
  color: var(--ansi-4);
}
.svc-log__text.ansi-fg-5 {
  color: var(--ansi-5);
}
.svc-log__text.ansi-fg-6 {
  color: var(--ansi-6);
}
.svc-log__text.ansi-fg-7 {
  color: var(--ansi-7);
}
.svc-log__text.ansi-fg-8 {
  color: var(--ansi-8);
}
.svc-log__text.ansi-fg-9 {
  color: var(--ansi-9);
}
.svc-log__text.ansi-fg-10 {
  color: var(--ansi-10);
}
.svc-log__text.ansi-fg-11 {
  color: var(--ansi-11);
}
.svc-log__text.ansi-fg-12 {
  color: var(--ansi-12);
}
.svc-log__text.ansi-fg-13 {
  color: var(--ansi-13);
}
.svc-log__text.ansi-fg-14 {
  color: var(--ansi-14);
}
.svc-log__text.ansi-fg-15 {
  color: var(--ansi-15);
}
.svc-log__text.ansi-inverse {
  background: var(--color-text-primary);
  color: var(--color-bg-canvas);
}
</style>
