<script setup lang="ts">
import { computed } from 'vue'
import { ChevronRight, FilePlus, FileText, Folder, FolderPlus, Search } from '@lucide/vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiListRow from '@workbench/shell/ui/UiListRow.vue'
import { createDoc, createFolder } from '../actions'
import {
  docCount,
  folderCount,
  search,
  searchResults,
  selectDoc,
  selectedDocId,
  toggleFolder,
  treeRows,
  type TreeRow,
} from '../state'

function onRow(row: TreeRow): void {
  selectDoc(row.doc.id)
  if (row.doc.kind === 'folder') toggleFolder(row.doc.id)
}

const hasSearch = computed(() => search.value.trim().length > 0)
</script>

<template>
  <div class="docs-sidebar">
    <div class="docs-sidebar__tools">
      <UiInput v-model="search" placeholder="搜索文档" label="搜索文档">
        <template #prefix><Search /></template>
      </UiInput>
      <UiIconButton :icon="FilePlus" label="新建文档" size="sm" @click="createDoc(null)" />
      <UiIconButton :icon="FolderPlus" label="新建文件夹" size="sm" @click="createFolder(null)" />
    </div>
    <p class="docs-sidebar__hint">{{ docCount }} 篇文档 · {{ folderCount }} 个文件夹</p>

    <div v-if="hasSearch" class="docs-sidebar__list">
      <UiListRow
        v-for="doc in searchResults"
        :key="doc.id"
        :active="selectedDocId === doc.id"
        @click="selectDoc(doc.id)"
      >
        <template #prefix><FileText class="doc-row__icon" aria-hidden="true" /></template>
        {{ doc.title }}
      </UiListRow>
      <p v-if="searchResults.length === 0" class="docs-sidebar__empty">没有匹配的文档</p>
    </div>

    <div v-else class="docs-sidebar__list" role="tree" aria-label="文档树">
      <div
        v-for="row in treeRows"
        :key="row.doc.id"
        class="doc-row"
        :class="{
          'is-active': selectedDocId === row.doc.id,
          'is-folder': row.doc.kind === 'folder',
        }"
        :style="{
          paddingInlineStart:
            'calc(var(--tree-indent-base) + ' + row.depth + ' * var(--tree-indent-step))',
        }"
        role="treeitem"
        tabindex="0"
        :aria-expanded="row.doc.kind === 'folder' ? row.expanded : undefined"
        @click="onRow(row)"
        @keydown.enter.prevent="onRow(row)"
      >
        <ChevronRight
          v-if="row.doc.kind === 'folder'"
          class="doc-row__chevron"
          :class="{ 'is-open': row.expanded }"
          aria-hidden="true"
        />
        <Folder v-if="row.doc.kind === 'folder'" class="doc-row__icon" aria-hidden="true" />
        <FileText v-else class="doc-row__icon" aria-hidden="true" />
        <span class="doc-row__title">{{ row.doc.title }}</span>
        <button
          v-if="row.doc.kind === 'folder'"
          type="button"
          class="doc-row__add"
          :aria-label="'在文件夹 ' + row.doc.title + ' 中新建文档'"
          @click.stop="createDoc(row.doc.id)"
        >
          <FilePlus aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<style>
.docs-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-4) 0;
}

.docs-sidebar__tools {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.docs-sidebar__tools > .ui-input {
  flex: 1;
  min-width: 0;
}

.docs-sidebar__hint {
  padding-inline: var(--space-3);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.docs-sidebar__list {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.docs-sidebar__empty {
  padding: var(--space-6) var(--space-3);
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.doc-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--sidebar-item-h);
  padding-inline-end: var(--space-2);
  border-radius: var(--sidebar-item-radius);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  text-align: start;
  cursor: default;
}

.doc-row:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.doc-row.is-active {
  background: var(--color-bg-selected);
  color: var(--color-text-primary);
}

.doc-row__chevron {
  width: 12px;
  height: 12px;
  color: var(--color-text-tertiary);
  transition: rotate var(--duration-fast) var(--ease-out);
}

.doc-row__chevron.is-open {
  rotate: 90deg;
}

.doc-row__icon {
  width: 13px;
  height: 13px;
  color: var(--color-text-tertiary);
}

.doc-row__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.doc-row__add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  color: var(--color-text-tertiary);
  opacity: 0;
}

.doc-row:hover .doc-row__add,
.doc-row__add:focus-visible {
  opacity: 1;
}

.doc-row__add:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.doc-row__add svg {
  width: 12px;
  height: 12px;
}
</style>
