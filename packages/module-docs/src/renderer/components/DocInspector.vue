<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, MousePointer2, Plus, Trash2 } from '@lucide/vue'
import { actions, entities, tagById } from '@workbench/shell/data/entities'
import { formatDateTime } from '@workbench/contracts/date'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiDialog from '@workbench/shell/ui/UiDialog.vue'
import UiEmpty from '@workbench/shell/ui/UiEmpty.vue'
import UiMenu from '@workbench/shell/ui/UiMenu.vue'
import UiMenuItem from '@workbench/shell/ui/UiMenuItem.vue'
import UiTag from '@workbench/shell/ui/UiTag.vue'
import { removeDoc } from '../actions'
import { selectedDoc } from '../state'

const doc = selectedDoc
const confirming = ref(false)

const isFolder = computed(() => doc.value?.kind === 'folder')
const tags = computed(() => entities.tags.value)

function tagName(tagId: string): string | null {
  return tagById.value.get(tagId)?.name ?? null
}

async function toggleTag(tagId: string): Promise<void> {
  if (!doc.value) return
  const tagIds = doc.value.tagIds.includes(tagId)
    ? doc.value.tagIds.filter((id) => id !== tagId)
    : [...doc.value.tagIds, tagId]
  await actions.documents.update(doc.value.id, { tagIds })
}

async function confirmRemove(): Promise<void> {
  if (!doc.value) return
  await removeDoc(doc.value.id)
  confirming.value = false
}

const metaRows = computed<[string, string][]>(() => {
  const d = doc.value
  if (!d) return []
  const rows: [string, string][] = isFolder.value ? [['类型', '文件夹']] : []
  rows.push(['创建', formatDateTime(d.createdAt)])
  rows.push(['更新', formatDateTime(d.updatedAt)])
  if (!isFolder.value) rows.push(['字数', String(d.content.replace(/\s/g, '').length)])
  return rows
})

const dialogTitle = computed(() => (isFolder.value ? '删除文件夹？' : '删除文档？'))
const dialogDescription = computed(() =>
  isFolder.value
    ? '「' + (doc.value?.title ?? '') + '」及其中的文档会一并删除，且无法恢复。'
    : '「' + (doc.value?.title ?? '') + '」删除后无法恢复。',
)
const confirmLabel = computed(() => (isFolder.value ? '删除文件夹' : '删除文档'))
</script>

<template>
  <div v-if="doc" class="inspector-form">
    <div class="field">
      <span class="field__label">信息</span>
      <dl class="inspector-meta">
        <div v-for="[label, value] in metaRows" :key="label" class="inspector-meta__row">
          <dt>{{ label }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
    </div>

    <div v-if="!isFolder" class="field">
      <span class="field__label">标签</span>
      <div class="inspector-tags">
        <UiTag
          v-for="tagId in doc.tagIds"
          :key="tagId"
          :color="tagById.get(tagId)?.color ?? 'slate'"
          :label="tagName(tagId) ?? undefined"
          removable
          @remove="toggleTag(tagId)"
        >
          {{ tagName(tagId) }}
        </UiTag>
        <UiMenu align="start">
          <template #trigger="{ trigger }">
            <button v-bind="trigger" type="button" class="inspector-tag-add">
              <Plus aria-hidden="true" />
              添加标签
            </button>
          </template>
          <UiMenuItem
            v-for="tag in tags"
            :key="tag.id"
            role="menuitemcheckbox"
            :checked="doc.tagIds.includes(tag.id)"
            keep-open
            @select="toggleTag(tag.id)"
          >
            <template #check>
              <Check v-if="doc.tagIds.includes(tag.id)" />
            </template>
            {{ tag.name }}
          </UiMenuItem>
        </UiMenu>
      </div>
    </div>

    <div class="inspector-foot">
      <span class="inspector-foot__spacer"></span>
      <UiButton variant="ghost" size="sm" :icon="Trash2" @click="confirming = true">删除</UiButton>
    </div>

    <UiDialog
      v-model:open="confirming"
      :title="dialogTitle"
      :description="dialogDescription"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirming = false">取消</UiButton>
        <UiButton variant="danger" @click="confirmRemove">{{ confirmLabel }}</UiButton>
      </template>
    </UiDialog>
  </div>

  <UiEmpty v-else :icon="MousePointer2" title="未选择文档" description="在左侧文档树里选一篇。" />
</template>

<style>
.inspector-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--panel-pad) var(--panel-pad) var(--space-5);
}

.inspector-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.inspector-tag-add {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--tag-h);
  padding-inline: var(--tag-px);
  border: var(--hairline) dashed var(--color-border-strong);
  border-radius: var(--tag-radius);
  color: var(--color-text-tertiary);
  font-size: var(--tag-font);
}

.inspector-tag-add:hover {
  color: var(--color-text-primary);
  border-color: var(--color-text-tertiary);
}

.inspector-tag-add svg {
  width: 12px;
  height: 12px;
}

.inspector-foot {
  display: flex;
  align-items: center;
  margin-block-start: var(--space-2);
  padding-block-start: var(--space-4);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.inspector-foot__spacer {
  flex: 1;
}

.inspector-meta {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.inspector-meta__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  font-size: var(--text-sm);
}

.inspector-meta__row dt {
  color: var(--color-text-secondary);
}

.inspector-meta__row dd {
  margin: 0;
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
}
</style>
