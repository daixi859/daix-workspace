<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Kanban, List, Plus, Rows3, Search, Trash2, X } from '@lucide/vue'
import type { Priority, TaskStatus } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { toast } from '@renderer/shell/state'
import UiButton from '@renderer/ui/UiButton.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import UiSegmented from '@renderer/ui/UiSegmented.vue'
import TaskBoard from '../components/TaskBoard.vue'
import TaskCreateDialog from '../components/TaskCreateDialog.vue'
import TaskTable from '../components/TaskTable.vue'
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  activeView,
  bulkRemove,
  bulkUpdate,
  checkedIds,
  clearChecked,
  createOpen,
  groupBy,
  layout,
  projectFilter,
  search,
  sortBy,
  tagFilter,
  visibleTasks,
  type TaskLayout,
} from '../state'

const GROUP_OPTIONS = [
  { value: 'status', label: '按状态' },
  { value: 'project', label: '按项目' },
  { value: 'priority', label: '按优先级' },
  { value: 'due', label: '按到期时间' },
] as const

const SORT_LABELS: Record<string, string> = {
  due: '按截止日期',
  priority: '按优先级',
  updated: '按更新时间',
  title: '按标题',
}

const LAYOUT_OPTIONS = [
  { value: 'list', label: '列表', icon: List },
  { value: 'board', label: '看板', icon: Kanban },
]

const confirmingBulkDelete = ref(false)

const projectName = computed(() =>
  projectFilter.value
    ? (entities.projects.value.find((project) => project.id === projectFilter.value)?.name ?? null)
    : null,
)
const tagName = computed(() =>
  tagFilter.value
    ? (entities.tags.value.find((tag) => tag.id === tagFilter.value)?.name ?? null)
    : null,
)

async function setBulkStatus(value: string): Promise<void> {
  await bulkUpdate({ status: value as TaskStatus })
  toast('已更新所选任务的状态', 'success')
}

async function setBulkPriority(value: string): Promise<void> {
  await bulkUpdate({ priority: value as Priority })
  toast('已更新所选任务的优先级', 'success')
}

async function confirmBulkDelete(): Promise<void> {
  await bulkRemove()
  confirmingBulkDelete.value = false
  toast('已删除所选任务')
}

function setSort(value: string): void {
  sortBy.value = value as typeof sortBy.value
}
</script>

<template>
  <div class="module tasks">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">{{ activeView?.name ?? '任务' }}</h1>
      <span class="module__toolbar-count">{{ visibleTasks.length }} 条</span>
      <span v-if="projectName" class="filter-chip">
        项目：{{ projectName }}
        <button type="button" aria-label="清除项目筛选" @click="projectFilter = null">
          <X aria-hidden="true" />
        </button>
      </span>
      <span v-if="tagName" class="filter-chip">
        标签：{{ tagName }}
        <button type="button" aria-label="清除标签筛选" @click="tagFilter = null">
          <X aria-hidden="true" />
        </button>
      </span>
      <span class="module__toolbar-spacer"></span>

      <UiInput v-model="search" class="tasks__search" placeholder="搜索任务" label="搜索任务">
        <template #prefix><Search /></template>
      </UiInput>

      <UiSegmented
        :model-value="layout"
        :options="LAYOUT_OPTIONS"
        label="展示形式"
        @update:model-value="(value: string) => (layout = value as TaskLayout)"
      />

      <UiMenu v-if="layout === 'list'" align="end">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            <Rows3 aria-hidden="true" />
            分组
          </button>
        </template>
        <UiMenuItem
          v-for="option in GROUP_OPTIONS"
          :key="option.value"
          role="menuitemradio"
          :checked="groupBy === option.value"
          @select="groupBy = option.value"
        >
          <template #check><Check v-if="groupBy === option.value" /></template>
          {{ option.label }}
        </UiMenuItem>
      </UiMenu>

      <UiMenu align="end">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            {{ SORT_LABELS[sortBy] }}
          </button>
        </template>
        <UiMenuItem
          v-for="(label, value) in SORT_LABELS"
          :key="value"
          role="menuitemradio"
          :checked="sortBy === value"
          @select="setSort(value)"
        >
          <template #check><Check v-if="sortBy === value" /></template>
          {{ label }}
        </UiMenuItem>
      </UiMenu>

      <UiButton variant="primary" :icon="Plus" @click="createOpen = true">新建任务</UiButton>
    </div>

    <div v-if="checkedIds.length > 0" class="selection-bar">
      <span class="selection-bar__count">已选择 {{ checkedIds.length }} 项</span>
      <UiMenu align="start">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            改状态
          </button>
        </template>
        <UiMenuItem
          v-for="option in STATUS_OPTIONS"
          :key="option.value"
          @select="setBulkStatus(option.value)"
        >
          {{ option.label }}
        </UiMenuItem>
      </UiMenu>
      <UiMenu align="start">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            改优先级
          </button>
        </template>
        <UiMenuItem
          v-for="option in PRIORITY_OPTIONS"
          :key="option.value"
          @select="setBulkPriority(option.value)"
        >
          {{ option.label }}
        </UiMenuItem>
      </UiMenu>
      <UiButton variant="ghost" size="sm" :icon="Trash2" @click="confirmingBulkDelete = true">
        删除
      </UiButton>
      <span class="module__toolbar-spacer"></span>
      <UiIconButton :icon="X" label="取消选择" size="sm" @click="clearChecked" />
    </div>

    <div class="module__body">
      <TaskBoard v-if="layout === 'board'" />
      <TaskTable v-else />
    </div>

    <TaskCreateDialog />

    <UiDialog
      v-model:open="confirmingBulkDelete"
      title="删除所选任务？"
      :description="'将删除 ' + checkedIds.length + ' 条任务，删除后无法恢复。'"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirmingBulkDelete = false"
          >取消</UiButton
        >
        <UiButton variant="danger" @click="confirmBulkDelete">删除任务</UiButton>
      </template>
    </UiDialog>
  </div>
</template>

<style>
.tasks__search {
  width: 180px;
}

.toolbar-button {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  height: var(--control-h);
  padding-inline: var(--control-px);
  border: var(--hairline) solid var(--color-border-control);
  border-radius: var(--radius-md);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  white-space: nowrap;
}

.toolbar-button:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text-primary);
}

.toolbar-button svg {
  width: 13px;
  height: 13px;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 22px;
  padding-inline: var(--space-3);
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-full);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.filter-chip button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  border-radius: var(--radius-full);
  color: var(--color-text-tertiary);
}

.filter-chip button:hover {
  background: var(--color-bg-active);
  color: var(--color-text-primary);
}

.filter-chip svg {
  width: 9px;
  height: 9px;
}

.selection-bar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex: none;
  min-height: 40px;
  padding-inline: var(--page-pad);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-selected);
}

.selection-bar__count {
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
</style>
