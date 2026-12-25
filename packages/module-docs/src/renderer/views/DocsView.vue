<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Columns2, Eye, FilePlus, FileText, Folder, Pencil } from '@lucide/vue'
import { actions, entities } from '@workbench/shell/data/entities'
import { docBreadcrumb } from '@workbench/module-docs/renderer/selectors'
import { formatDateTime } from '@workbench/contracts/date'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiEmpty from '@workbench/shell/ui/UiEmpty.vue'
import UiSegmented from '@workbench/shell/ui/UiSegmented.vue'
import Content from '@workbench/shell/shell/components/Content.vue'
import { createDoc } from '../actions'
import DocInspector from '../components/DocInspector.vue'
import DocsSidebar from '../components/DocsSidebar.vue'
import MarkdownPreview from '../components/MarkdownPreview.vue'
import {
  ensureExpanded,
  mode,
  saving,
  selectDoc,
  selectedDoc,
  selectedDocId,
  status,
  type DocMode,
} from '../state'

const MODE_OPTIONS = [
  { value: 'edit', label: '编辑', icon: Pencil },
  { value: 'split', label: '分栏', icon: Columns2 },
  { value: 'preview', label: '预览', icon: Eye },
]

const title = ref('')
const content = ref('')
const dirty = ref(false)
let timer: number | undefined

const doc = selectedDoc

const crumbs = computed(() => (doc.value ? docBreadcrumb(doc.value.id).slice(0, -1) : []))
const wordCount = computed(() => content.value.replace(/\s/g, '').length)
const childDocs = computed(() =>
  doc.value?.kind === 'folder'
    ? entities.documents.value
        .filter((child) => child.parentId === doc.value?.id)
        .sort((a, b) => (a.kind === b.kind ? a.order - b.order : a.kind === 'folder' ? -1 : 1))
    : [],
)

function load(id: string | null): void {
  const target = id ? entities.documents.value.find((candidate) => candidate.id === id) : undefined
  title.value = target?.title ?? ''
  content.value = target?.content ?? ''
  dirty.value = false
}

async function saveDoc(id: string, nextTitle: string, nextContent: string): Promise<void> {
  const current = entities.documents.value.find((candidate) => candidate.id === id)
  if (!current) return
  const patch: { title?: string; content?: string } = {}
  const trimmed = nextTitle.trim()
  if (trimmed && trimmed !== current.title) patch.title = trimmed
  if (current.kind === 'doc' && nextContent !== current.content) patch.content = nextContent
  if (Object.keys(patch).length === 0) return
  saving.value = true
  await actions.documents.update(id, patch)
  saving.value = false
}

watch(
  selectedDocId,
  (id, previous) => {
    window.clearTimeout(timer)
    if (previous) void saveDoc(previous, title.value, content.value)
    load(id)
  },
  { immediate: true },
)

function scheduleSave(): void {
  const id = selectedDocId.value
  if (!id) return
  dirty.value = true
  const nextTitle = title.value
  const nextContent = content.value
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    void saveDoc(id, nextTitle, nextContent).then(() => {
      dirty.value = false
    })
  }, 500)
}

onMounted(() => {
  if (selectedDocId.value) return
  const first = entities.documents.value
    .filter((candidate) => candidate.kind === 'doc')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  if (first) {
    selectDoc(first.id)
    ensureExpanded(first.id)
  }
})

onBeforeUnmount(() => {
  window.clearTimeout(timer)
  if (selectedDocId.value) void saveDoc(selectedDocId.value, title.value, content.value)
})
</script>

<template>
  <Content
    class="docs"
    inspector-title="文档信息"
    :inspector="selectedDoc !== null"
    :status="status"
  >
    <template #sidebar><DocsSidebar /></template>
    <template #inspector><DocInspector /></template>
    <template #toolbar>
      <span class="doc-crumbs">
        <template v-for="crumb in crumbs" :key="crumb.id">
          <span class="doc-crumbs__item">{{ crumb.title }}</span>
          <span class="doc-crumbs__sep" aria-hidden="true">/</span>
        </template>
        <span class="doc-crumbs__current">{{ doc?.title ?? '文档' }}</span>
      </span>
      <span class="content__toolbar-spacer"></span>
      <span class="doc-save" :data-state="saving ? 'saving' : dirty ? 'dirty' : 'saved'">
        {{ saving ? '保存中…' : dirty ? '待保存' : '已保存' }}
      </span>
      <UiSegmented
        :model-value="mode"
        :options="MODE_OPTIONS"
        label="阅读模式"
        @update:model-value="(value: string) => (mode = value as DocMode)"
      />
    </template>

    <div class="module__body docs__body">
      <div v-if="doc?.kind === 'doc'" class="doc">
        <header class="doc__head">
          <input
            v-model="title"
            class="doc__title"
            aria-label="文档标题"
            spellcheck="false"
            @input="scheduleSave"
            @blur="scheduleSave"
            @keydown.enter.prevent="($event.target as HTMLInputElement).blur()"
          />
          <p class="doc__meta">
            <span>更新于 {{ formatDateTime(doc.updatedAt) }}</span>
            <span class="doc__meta-dot" aria-hidden="true">·</span>
            <span>{{ wordCount }} 字</span>
          </p>
        </header>

        <div class="doc__panes" :data-mode="mode">
          <div v-if="mode !== 'preview'" class="doc__pane doc__pane--editor">
            <textarea
              v-model="content"
              class="doc__editor"
              aria-label="Markdown 源码"
              spellcheck="false"
              @input="scheduleSave"
            ></textarea>
          </div>
          <div v-if="mode !== 'edit'" class="doc__pane doc__pane--preview">
            <MarkdownPreview :source="content" />
          </div>
        </div>
      </div>

      <div v-else-if="doc?.kind === 'folder'" class="doc-folder">
        <h1 class="doc-folder__title">{{ doc.title }}</h1>
        <ul class="doc-folder__list">
          <li v-for="child in childDocs" :key="child.id">
            <button type="button" class="doc-folder__row" @click="selectDoc(child.id)">
              <Folder v-if="child.kind === 'folder'" class="doc-folder__icon" aria-hidden="true" />
              <FileText v-else class="doc-folder__icon" aria-hidden="true" />
              <span class="doc-folder__name">{{ child.title }}</span>
              <span class="doc-folder__time">{{ formatDateTime(child.updatedAt) }}</span>
            </button>
          </li>
        </ul>
        <UiButton variant="secondary" :icon="FilePlus" @click="createDoc(doc.id)">
          在此文件夹新建文档
        </UiButton>
      </div>

      <UiEmpty
        v-else
        :icon="FileText"
        title="未选择文档"
        description="在左侧文档树里选一篇，或者新建一篇。"
      />
    </div>
  </Content>
</template>

<style>
.docs__body {
  display: flex;
  flex-direction: column;
}

.doc {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.doc-crumbs {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  white-space: nowrap;
}

.doc-crumbs__item {
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.doc-crumbs__current {
  max-width: 240px;
  overflow: hidden;
  color: var(--color-text-secondary);
  text-overflow: ellipsis;
}

.doc-save {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.doc-save[data-state='saving'] {
  color: var(--accent-text);
}

.doc-save[data-state='dirty'] {
  color: var(--color-warning);
}

.doc__head {
  flex: none;
  padding: var(--page-pad) var(--page-pad) var(--space-4);
}

.doc__title {
  width: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--color-text-primary);
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  letter-spacing: -0.01em;
  line-height: var(--leading-tight);
}

.doc__meta {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-block-start: var(--space-4);
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.doc__meta-dot {
  color: var(--color-border-strong);
}

.doc__panes {
  display: flex;
  flex: 1;
  min-height: 0;
}

.doc__pane {
  flex: 1;
  min-width: 0;
  overflow: auto;
}

.doc__pane--editor {
  display: flex;
  overflow: hidden;
  padding: 0 var(--page-pad) var(--page-pad);
}

.doc__pane--preview {
  padding: 0 var(--page-pad) var(--page-pad);
}

.doc__panes[data-mode='split'] .doc__pane--editor {
  border-inline-end: var(--hairline) solid var(--color-border-subtle);
}

.doc__panes[data-mode='split'] .doc__pane--preview {
  padding-inline-start: var(--page-pad);
}

.doc__editor {
  display: block;
  flex: 1;
  width: 100%;
  height: 100%;
  min-height: 320px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--color-text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-md);
  line-height: var(--leading-relaxed);
  overflow: auto;
  resize: none;
}

.doc-folder {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  padding: var(--page-pad);
}

.doc-folder__title {
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
}

.doc-folder__list {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 720px;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.doc-folder__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  height: 40px;
  padding-inline: var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-raised);
  text-align: start;
}

.doc-folder__row:last-child {
  border-block-end: 0;
}

.doc-folder__row:hover {
  background: var(--color-bg-hover);
}

.doc-folder__icon {
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary);
}

.doc-folder__name {
  flex: 1;
  font-size: var(--text-md);
}

.doc-folder__time {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
</style>
