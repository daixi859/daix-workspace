<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RotateCcw } from '@lucide/vue'
import type { AppInfo } from '@shared/api'
import { actions, entities } from '@renderer/data/entities'
import { service } from '@renderer/data/service'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import SettingsSection from '@renderer/shell/components/SettingsSection.vue'

const info = ref<AppInfo | null>(null)
const confirming = ref(false)

onMounted(async () => {
  info.value = await service.app.info()
})

async function reset(): Promise<void> {
  await actions.resetData()
  confirming.value = false
  toast('已恢复演示数据', 'success')
}

const counts = () => ({
  documents: entities.documents.value.filter((doc) => doc.kind === 'doc').length,
  tags: entities.tags.value.length,
})
</script>

<template>
  <SettingsSection title="关于">
    <p class="settings__group-hint">
      Workspace 0.1.0 —
      只支持桌面的模块化工作台。这一版的外观、模块开关与窗口状态保存在本机数据库，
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
        <dt>数据量</dt>
        <dd>
          {{ counts().documents }} 篇文档 · {{ counts().tags }} 个标签
        </dd>
      </div>
    </dl>

    <div class="about-actions">
      <UiButton :icon="RotateCcw" variant="secondary" @click="confirming = true">
        恢复演示数据
      </UiButton>
      <p class="about-actions__hint">
        会把文档与标签恢复成初始演示数据，外观与模块开关不受影响。
      </p>
    </div>

    <UiDialog
      v-model:open="confirming"
      title="恢复演示数据？"
      description="当前的文档与标签改动会丢失，且无法撤销。"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirming = false">取消</UiButton>
        <UiButton variant="danger" @click="reset">恢复数据</UiButton>
      </template>
    </UiDialog>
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

.about-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.about-actions__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}
</style>
