<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Priority, ProjectStatus } from '@shared/types'
import { actions, entities } from '@renderer/data/entities'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiSelect from '@renderer/ui/UiSelect.vue'
import UiTextarea from '@renderer/ui/UiTextarea.vue'
import { STATUS_LABEL, createOpen, select } from '../state'

const name = ref('')
const description = ref('')
const status = ref<ProjectStatus>('planning')
const priority = ref<Priority>('medium')
const ownerId = ref('none')
const startDate = ref('')
const dueDate = ref('')

watch(createOpen, (open) => {
  if (!open) return
  name.value = ''
  description.value = ''
  status.value = 'planning'
  priority.value = 'medium'
  ownerId.value = 'none'
  startDate.value = ''
  dueDate.value = ''
})

const STATUS_OPTIONS = (Object.keys(STATUS_LABEL) as ProjectStatus[]).map((value) => ({
  value,
  label: STATUS_LABEL[value],
}))

const PRIORITY_OPTIONS = [
  { value: 'urgent', label: '紧急' },
  { value: 'high', label: '高' },
  { value: 'medium', label: '中' },
  { value: 'low', label: '低' },
]

const ownerOptions = computed(() => [
  { value: 'none', label: '未分配' },
  ...entities.members.value.map((member) => ({ value: member.id, label: member.name })),
])

async function submit(): Promise<void> {
  const value = name.value.trim()
  if (!value) return
  const project = await actions.projects.create({
    name: value,
    description: description.value,
    status: status.value,
    priority: priority.value,
    ownerId: ownerId.value === 'none' ? null : ownerId.value,
    startDate: startDate.value || null,
    dueDate: dueDate.value || null,
  })
  createOpen.value = false
  select(project.id)
  toast('已创建项目 ' + project.key, 'success')
}
</script>

<template>
  <UiDialog
    v-model:open="createOpen"
    title="新建项目"
    description="名称是唯一必填项，进度会由项目下的任务自动算出。"
    :dismissable="false"
  >
    <form class="form" @submit.prevent="submit">
      <div class="field">
        <span class="field__label">名称</span>
        <UiInput
          v-model="name"
          autofocus
          placeholder="例如：官网改版"
          label="项目名称"
          @enter="submit"
        />
      </div>
      <div class="form__row">
        <div class="field">
          <span class="field__label">状态</span>
          <UiSelect
            :model-value="status"
            :options="STATUS_OPTIONS"
            label="状态"
            @update:model-value="(value) => (status = value as ProjectStatus)"
          />
        </div>
        <div class="field">
          <span class="field__label">优先级</span>
          <UiSelect
            :model-value="priority"
            :options="PRIORITY_OPTIONS"
            label="优先级"
            @update:model-value="(value) => (priority = value as Priority)"
          />
        </div>
      </div>
      <div class="form__row">
        <div class="field">
          <span class="field__label">负责人</span>
          <UiSelect v-model="ownerId" :options="ownerOptions" label="负责人" />
        </div>
        <div class="field">
          <span class="field__label">截止日期</span>
          <UiInput v-model="dueDate" type="date" label="截止日期" />
        </div>
      </div>
      <div class="field">
        <span class="field__label">说明</span>
        <UiTextarea v-model="description" :rows="3" label="项目说明" placeholder="目标与范围" />
      </div>
    </form>
    <template #footer>
      <UiButton variant="secondary" @click="createOpen = false">取消</UiButton>
      <UiButton variant="primary" :disabled="!name.trim()" @click="submit">创建项目</UiButton>
    </template>
  </UiDialog>
</template>
