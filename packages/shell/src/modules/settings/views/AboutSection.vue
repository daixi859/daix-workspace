<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { AppInfo } from '@workbench/contracts/types'
import { service } from '@workbench/shell/data/service'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'

const info = ref<AppInfo | null>(null)

onMounted(async () => {
  info.value = await service.app.info()
})
</script>

<template>
  <SettingsSection title="关于">
    <p class="settings__group-hint">
      Workspace 0.1.0 — 只支持桌面的模块化工作台。这一版的外观、模块开关与窗口状态保存在本机数据库，
      文档与标签的演示数据同样保存在本机。
    </p>

    <dl class="about-grid">
      <div class="about-row">
        <dt>应用版本</dt>
        <dd>{{ info?.version ?? '—' }}</dd>
      </div>
      <div class="about-row">
        <dt>Electron</dt>
        <dd>{{ info?.electron ?? '—' }}</dd>
      </div>
      <div class="about-row">
        <dt>Chromium</dt>
        <dd>{{ info?.chromium ?? '—' }}</dd>
      </div>
      <div class="about-row">
        <dt>Node.js</dt>
        <dd>{{ info?.node ?? '—' }}</dd>
      </div>
      <div class="about-row">
        <dt>V8</dt>
        <dd>{{ info?.v8 ?? '—' }}</dd>
      </div>
      <div class="about-row">
        <dt>本机存储路径</dt>
        <dd class="about-path" :title="info?.storagePath">{{ info?.storagePath ?? '—' }}</dd>
      </div>
    </dl>
  </SettingsSection>
</template>

<style>
.about-grid {
  display: flex;
  flex-direction: column;
  max-width: 620px;
  margin: 0;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.about-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-3) var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-raised);
  font-size: var(--text-md);
}

.about-row:last-child {
  border-block-end: 0;
}

.about-row dt {
  color: var(--color-text-secondary);
}

.about-row dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.about-path {
  overflow-wrap: anywhere;
  text-align: end;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}
</style>
