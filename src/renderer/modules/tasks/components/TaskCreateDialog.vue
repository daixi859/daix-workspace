<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Priority, TaskStatus } from '@shared/types'
import { actions, entities } from '@renderer/data/entities'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiSelect from '@renderer/ui/UiSelect.vue'
import { PRIORITY_OPTIONS, STATUS_OPTIONS, createOpen, createStatus, select } from '../state'

const title = ref('')
const status = ref<TaskStatus>('todo')
const priority = ref<Priority>('medium')
const assigneeId = ref('none')
const projectId = ref('none')
const dueDate = ref('')

watch(createOpen, (open) => {
  if (!open) return
  title.value = ''
  status.value = createStatus.value
  priority.value = 'medium'
  assigneeId.value = 'none'
  projectId.value = 'none'
  dueDate.value = ''
})

const memberOptions = computed(() => [
  { value: 'none', label: '未分配' },
  ...entities.members.value.map((member) => ({ value: member.id, label: member.name })),
])

const projectOptions = computed(() => [
  { value: 'none', label: '不属于项目' },
  ...entities.projects.value.map((project) => ({ value: project.id, label: project.name })),
])

async function submit(): Promise<void> {
  const value = title.value.trim()
  if (!value) return
  const task = await actions.tasks.create({
    title: value,
    status: status.value,
    priority: priority.value,
    assigneeId: assigneeId.value === 'none' ? null : assigneeId.value,
    projectId: projectId.value === 'none' ? null : projectId.value,
    dueDate: dueDate.value || null,
  })
  createOpen.value = false
  select(task.id)
  toast('已创建任务 ' + task.key, 'success')
}
</script>

<template>
  <UiDialog
    v-model:open="createOpen"
    title="新建任务"
    description="标题是唯一必填项，其余可以之后在检查器里补。"
    :dismissable="false"
  >
    <form class="form" @submit.prevent="submit">
      <div class="field">
        <span class="field__label">标题</span>
        <UiInput
          v-model="title"
          autofocus
          placeholder="例如：首页首屏文案定稿"
          label="任务标题"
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
            @update:model-value="(value) => (status = value as TaskStatus)"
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
          <UiSelect v-model="assigneeId" :options="memberOptions" label="负责人" />
        </div>
        <div class="field">
          <span class="field__label">项目</span>
          <UiSelect v-model="projectId" :options="projectOptions" label="项目" />
        </div>
      </div>
      <div class="field">
        <span class="field__label">截止日期</span>
        <UiInput v-model="dueDate" type="date" label="截止日期" />
      </div>
    </form>
    <template #footer>
      <UiButton variant="secondary" @click="createOpen = false">取消</UiButton>
      <UiButton variant="primary" :disabled="!title.trim()" @click="submit">创建任务</UiButton>
    </template>
  </UiDialog>
</template>

<style>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.form__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-5);
}
</style>
