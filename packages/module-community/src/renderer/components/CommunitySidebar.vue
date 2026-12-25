<script setup lang="ts">
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiSegmented from '@workbench/shell/ui/UiSegmented.vue'
import { attachment, filtersActive, kind, postList, resetFilters } from '../state'

const { total } = postList

const ATTACHMENT_OPTIONS = [
  { value: 'any', label: '不限' },
  { value: 'yes', label: '有附件' },
  { value: 'no', label: '无附件' },
]
const KIND_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'question', label: '问答' },
  { value: 'article', label: '文章' },
]

function onAttachment(value: string): void {
  if (value === 'any' || value === 'yes' || value === 'no') attachment.value = value
}

function onKind(value: string): void {
  if (value === 'all' || value === 'question' || value === 'article') kind.value = value
}
</script>

<template>
  <div class="community-sidebar">
    <div class="community-sidebar__field">
      <span class="field__label">附件</span>
      <UiSegmented
        :model-value="attachment"
        :options="ATTACHMENT_OPTIONS"
        label="附件"
        @update:model-value="onAttachment"
      />
    </div>

    <div class="community-sidebar__field">
      <span class="field__label">类型</span>
      <UiSegmented
        :model-value="kind"
        :options="KIND_OPTIONS"
        label="类型"
        @update:model-value="onKind"
      />
    </div>

    <p class="community-sidebar__summary">
      {{ filtersActive ? '匹配 ' + total.toLocaleString('zh-CN') + ' 条动态' : '' }}
    </p>
    <UiButton v-if="filtersActive" size="sm" variant="ghost" @click="resetFilters"
      >清除筛选</UiButton
    >
  </div>
</template>

<style>
.community-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--panel-gap);
  padding: var(--space-2) var(--panel-pad) 0;
}

.community-sidebar__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* 模块侧边栏窄：分段控件撑满一行，各项均分 */
.community-sidebar .ui-segmented {
  display: flex;
  width: 100%;
}

.community-sidebar .ui-segmented__item {
  flex: 1;
  padding-inline: 0;
}

.community-sidebar__summary {
  min-height: 1em;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
</style>
