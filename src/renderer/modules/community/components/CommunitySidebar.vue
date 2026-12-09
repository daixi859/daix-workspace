<script setup lang="ts">
import { Search, X } from '@lucide/vue'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import UiButton from '@renderer/ui/UiButton.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiSegmented from '@renderer/ui/UiSegmented.vue'
import {
  attachment,
  filtersActive,
  keyword,
  kind,
  resetFilters,
  scope,
  searchFocus,
  total,
} from '../state'

const SCOPE_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'author', label: '作者' },
  { value: 'content', label: '内容' },
]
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

const root = ref<HTMLElement | null>(null)

const draft = ref(keyword.value)
let timer: number | undefined

function syncDraft(value: string): void {
  // 「清除筛选」等外部改动 keyword 时，取消未触发的防抖并回填输入框
  window.clearTimeout(timer)
  if (draft.value.trim() !== value) draft.value = value
}

onMounted(() => {
  searchFocus.value = () => root.value?.querySelector('input')?.focus()
})

// 输入停顿 300ms 再搜；回车立即搜
watch(draft, (value) => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    keyword.value = value.trim()
  }, 300)
})

watch(keyword, syncDraft)

onBeforeUnmount(() => {
  window.clearTimeout(timer)
  searchFocus.value = null
})

function searchNow(): void {
  window.clearTimeout(timer)
  keyword.value = draft.value.trim()
}

function clearSearch(): void {
  draft.value = ''
  searchNow()
}

function onScope(value: string): void {
  if (value === 'all' || value === 'author' || value === 'content') scope.value = value
}

function onAttachment(value: string): void {
  if (value === 'any' || value === 'yes' || value === 'no') attachment.value = value
}

function onKind(value: string): void {
  if (value === 'all' || value === 'question' || value === 'article') kind.value = value
}
</script>

<template>
  <div ref="root" class="community-sidebar">
    <UiInput
      v-model="draft"
      type="search"
      label="搜索动态"
      placeholder="搜索作者或内容"
      @enter="searchNow"
    >
      <template #prefix><Search aria-hidden="true" /></template>
      <template v-if="draft" #suffix>
        <UiIconButton :icon="X" label="清除搜索" size="sm" @click="clearSearch" />
      </template>
    </UiInput>

    <div v-if="keyword" class="community-sidebar__field">
      <span class="field__label">搜索范围</span>
      <UiSegmented
        :model-value="scope"
        :options="SCOPE_OPTIONS"
        label="搜索范围"
        @update:model-value="onScope"
      />
    </div>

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

/* 用自绘的清除按钮，不要 Chromium 给 search 输入框的原生小叉 */
.community-sidebar input[type='search']::-webkit-search-cancel-button {
  display: none;
}

.community-sidebar__summary {
  min-height: 1em;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
</style>
