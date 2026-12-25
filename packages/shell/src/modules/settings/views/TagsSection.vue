<script setup lang="ts">
import { computed, ref } from 'vue'
import { Trash2 } from '@lucide/vue'
import type { TagColor } from '@workbench/contracts/types'
import { actions, entities } from '@workbench/shell/data/entities'
import { toast } from '@workbench/shell/shell/state'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiSelect from '@workbench/shell/ui/UiSelect.vue'
import UiTag from '@workbench/shell/ui/UiTag.vue'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'

const tags = computed(() => entities.tags.value)
const drafts = ref<Record<string, string>>({})
const newName = ref('')
const newColor = ref<TagColor>('slate')

const COLOR_OPTIONS: { value: TagColor; label: string }[] = [
  { value: 'slate', label: '石墨' },
  { value: 'red', label: '红' },
  { value: 'amber', label: '琥珀' },
  { value: 'green', label: '绿' },
  { value: 'teal', label: '青' },
  { value: 'blue', label: '蓝' },
  { value: 'violet', label: '紫' },
]

function draftFor(id: string, name: string): string {
  return drafts.value[id] ?? name
}

async function save(id: string, name: string): Promise<void> {
  const next = (drafts.value[id] ?? '').trim()
  delete drafts.value[id]
  if (!next || next === name) return
  await actions.tags.update(id, { name: next })
  toast('标签已更新', 'success')
}

async function add(): Promise<void> {
  const name = newName.value.trim()
  if (!name) return
  await actions.tags.create({ name, color: newColor.value })
  newName.value = ''
  toast('已添加标签', 'success')
}

async function remove(id: string, name: string): Promise<void> {
  await actions.tags.remove(id)
  toast('已删除标签 ' + name)
}

async function recolor(id: string, color: TagColor): Promise<void> {
  await actions.tags.update(id, { color })
}
</script>

<template>
  <SettingsSection title="标签" hint="全工作台共用一个标签池，用来标记文档。">
    <ul class="roster">
      <li v-for="tag in tags" :key="tag.id" class="roster__row">
        <UiTag :color="tag.color" class="roster__tag">{{ tag.name }}</UiTag>
        <UiInput
          class="roster__name"
          :model-value="draftFor(tag.id, tag.name)"
          :label="'标签名称 ' + tag.name"
          @update:model-value="(value) => (drafts = { ...drafts, [tag.id]: value })"
          @enter="save(tag.id, tag.name)"
          @blur="save(tag.id, tag.name)"
        />
        <UiSelect
          class="roster__color"
          :model-value="tag.color"
          :options="COLOR_OPTIONS"
          :label="'标签颜色 ' + tag.name"
          size="sm"
          @update:model-value="(value) => recolor(tag.id, value as TagColor)"
        />
        <UiIconButton
          :icon="Trash2"
          :label="'删除标签 ' + tag.name"
          size="sm"
          @click="remove(tag.id, tag.name)"
        />
      </li>
    </ul>

    <div class="roster__add">
      <UiInput v-model="newName" label="新标签名称" placeholder="新标签名称" @enter="add" />
      <UiSelect
        v-model="newColor"
        :options="COLOR_OPTIONS"
        label="新标签颜色"
        size="md"
        @update:model-value="(value) => (newColor = value as TagColor)"
      />
      <UiButton variant="primary" :disabled="!newName.trim()" @click="add">添加标签</UiButton>
    </div>
  </SettingsSection>
</template>

<style>
.roster {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.roster__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.roster__tag {
  flex: 0 0 auto;
  min-width: 56px;
  justify-content: center;
}

.roster__name {
  flex: 1 1 auto;
  min-width: 0;
}

.roster__color {
  flex: 0 0 110px;
}

.roster__add {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding-block-start: var(--space-6);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.roster__add .ui-input {
  flex: 1 1 auto;
  min-width: 0;
}
</style>
