<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, FileText, MousePointer2, Plus, Trash2 } from '@lucide/vue'
import { actions, entities } from '@renderer/data/entities'
import { formatDateTime } from '@renderer/lib/date'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiEmpty from '@renderer/ui/UiEmpty.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import UiTag from '@renderer/ui/UiTag.vue'
import { removeDoc } from '../actions'
import { extractOutline } from '../markdown'
import { selectedDoc } from '../state'

const doc = selectedDoc
const confirming = ref(false)

const outline = computed(() => (doc.value?.kind === 'doc' ? extractOutline(doc.value.content) : []))

const author = computed(
  () => entities.members.value.find((member) => member.id === doc.value?.authorId) ?? null,
)

const tags = computed(() => entities.tags.value)

function tagOf(tagId: string) {
  return entities.tags.value.find((tag) => tag.id === tagId) ?? null
}

function scrollTo(id: string): void {
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
</script>

<template>
  <div v-if="doc && doc.kind === 'doc'" class="inspector-form">
    <div class="field">
      <span class="field__label">大纲</span>
      <ol v-if="outline.length > 0" class="outline">
        <li v-for="item in outline" :key="item.id">
          <button
            type="button"
            class="outline__item"
            :class="'is-h' + item.level"
            @click="scrollTo(item.id)"
          >
            {{ item.text }}
          </button>
        </li>
      </ol>
      <p v-else class="outline__empty">这篇文档还没有标题。</p>
    </div>

    <div class="field">
      <span class="field__label">信息</span>
      <dl class="inspector-meta">
        <div class="inspector-meta__row">
          <dt>作者</dt>
          <dd>
            <span v-if="author" class="inspector-meta__author">
              <UiAvatar :name="author.name" :color="author.color" size="sm" />
              {{ author.name }}
            </span>
            <span v-else>—</span>
          </dd>
        </div>
        <div class="inspector-meta__row">
          <dt>创建</dt>
          <dd>{{ formatDateTime(doc.createdAt) }}</dd>
        </div>
        <div class="inspector-meta__row">
          <dt>更新</dt>
          <dd>{{ formatDateTime(doc.updatedAt) }}</dd>
        </div>
        <div class="inspector-meta__row">
          <dt>字数</dt>
          <dd>{{ doc.content.replace(/\s/g, '').length }}</dd>
        </div>
      </dl>
    </div>

    <div class="field">
      <span class="field__label">标签</span>
      <div class="inspector-tags">
        <UiTag
          v-for="tagId in doc.tagIds"
          :key="tagId"
          :color="tagOf(tagId)?.color ?? 'slate'"
          :label="tagOf(tagId)?.name"
          removable
          @remove="toggleTag(tagId)"
        >
          {{ tagOf(tagId)?.name }}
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
      title="删除文档？"
      :description="'「' + doc.title + '」删除后无法恢复。'"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirming = false">取消</UiButton>
        <UiButton variant="danger" @click="confirmRemove">删除文档</UiButton>
      </template>
    </UiDialog>
  </div>

  <UiEmpty
    v-else-if="doc && doc.kind === 'folder'"
    :icon="FileText"
    title="文件夹"
    description="文件夹没有正文，选中的文件夹里的文档会显示在主区域。"
  />

  <UiEmpty v-else :icon="MousePointer2" title="未选择文档" description="在左侧文档树里选一篇。" />
</template>

<style>
.outline {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.outline__item {
  display: block;
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  text-align: start;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.outline__item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.outline__item.is-h2 {
  padding-inline-start: var(--space-6);
}

.outline__item.is-h3 {
  padding-inline-start: var(--space-8);
  color: var(--color-text-tertiary);
}

.outline__empty {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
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

.inspector-meta__author {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}
</style>
