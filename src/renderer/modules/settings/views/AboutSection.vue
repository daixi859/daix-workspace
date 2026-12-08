<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RotateCcw } from '@lucide/vue'
import type { AppInfo } from '@shared/api'
import { actions, entities } from '@renderer/data/entities'
import { service } from '@renderer/data/service'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'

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
  tasks: entities.tasks.value.length,
  projects: entities.projects.value.length,
  documents: entities.documents.value.length,
})
</script>

<template>
  <section class="settings__group">
    <h2 class="settings__group-title">关于</h2>
    <p class="settings__group-hint">
      Daix Workspace 0.1.0 —
      只支持桌面的模块化工作台。这一版的外观、模块、成员与标签变更会保存在本机，
      任务、文档、项目等演示数据同样保存在本机。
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
          {{ counts().tasks }} 条任务 · {{ counts().projects }} 个项目 ·
          {{ counts().documents }} 篇文档
        </dd>
      </div>
    </dl>

    <div class="about-actions">
      <UiButton :icon="RotateCcw" variant="secondary" @click="confirming = true">
        恢复演示数据
      </UiButton>
      <p class="about-actions__hint">
        会把任务、项目、文档、成员、标签与视图恢复成初始数据，外观设置不受影响。
      </p>
    </div>

    <UiDialog
      v-model:open="confirming"
      title="恢复演示数据？"
      description="当前的任务、项目、文档改动会丢失，且无法撤销。"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirming = false">取消</UiButton>
        <UiButton variant="danger" @click="reset">恢复数据</UiButton>
      </template>
    </UiDialog>
  </section>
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
