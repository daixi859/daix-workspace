<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Plus,
  Search,
  Trash2,
  X,
} from '@lucide/vue'
import type { Priority, ProjectStatus } from '@shared/types'
import { entities } from '@renderer/data/entities'
import { projectProgress } from '@renderer/data/selectors'
import { formatDayCompact } from '@renderer/lib/date'
import { toast } from '@renderer/shell/state'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiButton from '@renderer/ui/UiButton.vue'
import UiCheckbox from '@renderer/ui/UiCheckbox.vue'
import UiDialog from '@renderer/ui/UiDialog.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import UiProgress from '@renderer/ui/UiProgress.vue'
import UiProjectStatusIcon from '@renderer/ui/UiProjectStatusIcon.vue'
import UiTag from '@renderer/ui/UiTag.vue'
import ProjectCreateDialog from '../components/ProjectCreateDialog.vue'
import {
  COLUMN_LABELS,
  STATUS_LABEL,
  activeView,
  allChecked,
  allProjects,
  bulkRemove,
  bulkUpdate,
  checkedIds,
  clearChecked,
  createOpen,
  groupBy,
  page,
  pageCount,
  pageSize,
  pagedGroups,
  search,
  selectedId,
  setPage,
  setSort,
  sortBy,
  sortDir,
  tagFilter,
  toggleCheckAll,
  toggleChecked,
  visibleColumns,
  type ColumnId,
  type ProjectSort,
} from '../state'

const COLUMNS: { id: ColumnId; width: string; sort?: ProjectSort }[] = [
  { id: 'name', width: 'auto', sort: 'name' },
  { id: 'status', width: '112px', sort: 'status' },
  { id: 'owner', width: '92px', sort: 'owner' },
  { id: 'priority', width: '64px', sort: 'priority' },
  { id: 'progress', width: '136px', sort: 'progress' },
  { id: 'tasks', width: '64px' },
  { id: 'dates', width: '150px', sort: 'due' },
  { id: 'tags', width: '120px' },
  { id: 'updated', width: '96px', sort: 'updated' },
]

const columns = computed(() => COLUMNS.filter((column) => visibleColumns.value[column.id]))

const COLUMN_OPTIONS = (Object.keys(COLUMN_LABELS) as ColumnId[]).filter((id) => id !== 'name')

const GROUP_OPTIONS = [
  { value: 'none', label: '不分组' },
  { value: 'status', label: '按状态' },
  { value: 'owner', label: '按负责人' },
] as const

const confirmingBulkDelete = ref(false)

const tagName = computed(() =>
  tagFilter.value
    ? (entities.tags.value.find((tag) => tag.id === tagFilter.value)?.name ?? null)
    : null,
)

function memberOf(memberId: string | null) {
  return entities.members.value.find((member) => member.id === memberId) ?? null
}

function tagOf(tagId: string) {
  return entities.tags.value.find((tag) => tag.id === tagId) ?? null
}

function setPageSize(size: number): void {
  pageSize.value = size
  page.value = 0
}

function sortState(column: {
  id: ColumnId
  sort?: ProjectSort
}): 'ascending' | 'descending' | 'none' {
  if (!column.sort || sortBy.value !== column.sort) return 'none'
  return sortDir.value === 'asc' ? 'ascending' : 'descending'
}

function toggleColumn(id: ColumnId): void {
  visibleColumns.value = { ...visibleColumns.value, [id]: !visibleColumns.value[id] }
}

async function setBulkStatus(value: string): Promise<void> {
  await bulkUpdate({ status: value as ProjectStatus })
  toast('已更新所选项目的状态', 'success')
}

async function setBulkOwner(value: string): Promise<void> {
  await bulkUpdate({ ownerId: value === 'none' ? null : value })
  toast('已更新所选项目的负责人', 'success')
}

async function setBulkPriority(value: string): Promise<void> {
  await bulkUpdate({ priority: value as Priority })
  toast('已更新所选项目的优先级', 'success')
}

async function confirmBulkDelete(): Promise<void> {
  await bulkRemove()
  confirmingBulkDelete.value = false
  toast('已删除所选项目')
}

const ownerOptions = computed(() => [
  { value: 'none', label: '未分配' },
  ...entities.members.value.map((member) => ({ value: member.id, label: member.name })),
])
</script>

<template>
  <div class="module projects">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">{{ activeView?.name ?? '项目' }}</h1>
      <span class="module__toolbar-count">{{ allProjects.length }} 个</span>
      <span v-if="tagName" class="filter-chip">
        标签：{{ tagName }}
        <button type="button" aria-label="清除标签筛选" @click="tagFilter = null">
          <X aria-hidden="true" />
        </button>
      </span>
      <span class="module__toolbar-spacer"></span>

      <UiInput v-model="search" class="tasks__search" placeholder="搜索项目" label="搜索项目">
        <template #prefix><Search /></template>
      </UiInput>

      <UiMenu align="end">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            {{ GROUP_OPTIONS.find((option) => option.value === groupBy)?.label ?? '不分组' }}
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
            <Columns3 aria-hidden="true" />
            列
          </button>
        </template>
        <UiMenuItem
          v-for="id in COLUMN_OPTIONS"
          :key="id"
          role="menuitemcheckbox"
          :checked="visibleColumns[id]"
          keep-open
          @select="toggleColumn(id)"
        >
          <template #check><Check v-if="visibleColumns[id]" /></template>
          {{ COLUMN_LABELS[id] }}
        </UiMenuItem>
      </UiMenu>

      <UiButton variant="primary" :icon="Plus" @click="createOpen = true">新建项目</UiButton>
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
          v-for="(label, value) in STATUS_LABEL"
          :key="value"
          @select="setBulkStatus(value)"
        >
          {{ label }}
        </UiMenuItem>
      </UiMenu>
      <UiMenu align="start">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            改负责人
          </button>
        </template>
        <UiMenuItem
          v-for="option in ownerOptions"
          :key="option.value"
          @select="setBulkOwner(option.value)"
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
        <UiMenuItem value="urgent" @select="setBulkPriority('urgent')">紧急</UiMenuItem>
        <UiMenuItem value="high" @select="setBulkPriority('high')">高</UiMenuItem>
        <UiMenuItem value="medium" @select="setBulkPriority('medium')">中</UiMenuItem>
        <UiMenuItem value="low" @select="setBulkPriority('low')">低</UiMenuItem>
      </UiMenu>
      <UiButton variant="ghost" size="sm" :icon="Trash2" @click="confirmingBulkDelete = true">
        删除
      </UiButton>
      <span class="module__toolbar-spacer"></span>
      <UiIconButton :icon="X" label="取消选择" size="sm" @click="clearChecked" />
    </div>

    <div class="module__body">
      <table class="project-table">
        <colgroup>
          <col style="width: 34px" />
          <col v-for="column in columns" :key="column.id" :style="{ width: column.width }" />
        </colgroup>
        <thead>
          <tr>
            <th class="project-table__check">
              <UiCheckbox
                :model-value="allChecked"
                :indeterminate="checkedIds.length > 0 && !allChecked"
                label="全选项目"
                @update:model-value="toggleCheckAll"
              />
            </th>
            <th
              v-for="column in columns"
              :key="column.id"
              scope="col"
              :aria-sort="column.sort ? sortState(column) : undefined"
            >
              <button
                v-if="column.sort"
                type="button"
                class="project-table__sort"
                @click="setSort(column.sort!)"
              >
                {{ COLUMN_LABELS[column.id] }}
                <ArrowUp
                  v-if="sortState(column) === 'ascending'"
                  class="project-table__sort-icon"
                  aria-hidden="true"
                />
                <ArrowDown
                  v-else-if="sortState(column) === 'descending'"
                  class="project-table__sort-icon"
                  aria-hidden="true"
                />
              </button>
              <span v-else>{{ COLUMN_LABELS[column.id] }}</span>
            </th>
          </tr>
        </thead>
        <tbody v-for="group in pagedGroups" :key="group.key">
          <tr v-if="groupBy !== 'none'" class="task-group-row">
            <th :colspan="columns.length + 1">
              <span class="task-group-row__label">{{ group.label }}</span>
              <span class="task-group-row__count">{{ group.projects.length }}</span>
            </th>
          </tr>
          <tr
            v-for="project in group.projects"
            :key="project.id"
            class="project-row"
            :class="{ 'is-selected': selectedId === project.id }"
            tabindex="0"
            @click="selectedId = project.id"
            @keydown.enter.prevent="selectedId = project.id"
          >
            <td class="project-table__check" @click.stop>
              <UiCheckbox
                :model-value="checkedIds.includes(project.id)"
                :label="'选择项目 ' + project.name"
                @update:model-value="toggleChecked(project.id)"
              />
            </td>
            <td v-for="column in columns" :key="column.id" :data-col="column.id">
              <template v-if="column.id === 'name'">
                <span class="project-name">{{ project.name }}</span>
                <span class="task-key">{{ project.key }}</span>
              </template>
              <template v-else-if="column.id === 'status'">
                <span class="project-status">
                  <UiProjectStatusIcon :status="project.status" />
                  {{ STATUS_LABEL[project.status] }}
                </span>
              </template>
              <template v-else-if="column.id === 'owner'">
                <span v-if="memberOf(project.ownerId)" class="project-owner">
                  <UiAvatar
                    :name="memberOf(project.ownerId)!.name"
                    :color="memberOf(project.ownerId)!.color"
                    size="sm"
                  />
                </span>
                <span v-else class="task-muted">—</span>
              </template>
              <template v-else-if="column.id === 'priority'">
                <span class="project-priority">{{
                  project.priority === 'urgent'
                    ? '紧急'
                    : project.priority === 'high'
                      ? '高'
                      : project.priority === 'medium'
                        ? '中'
                        : '低'
                }}</span>
              </template>
              <template v-else-if="column.id === 'progress'">
                <span class="project-progress">
                  <UiProgress
                    :value="projectProgress(project.id).ratio"
                    :label="project.name + '进度'"
                  />
                  <span class="project-progress__text">
                    {{ Math.round(projectProgress(project.id).ratio * 100) }}%
                  </span>
                </span>
              </template>
              <template v-else-if="column.id === 'tasks'">
                <span class="project-tasks">
                  {{ projectProgress(project.id).done }}/{{ projectProgress(project.id).total }}
                </span>
              </template>
              <template v-else-if="column.id === 'dates'">
                <span class="project-dates">
                  {{ project.startDate ? formatDayCompact(project.startDate) : '—' }} →
                  {{ project.dueDate ? formatDayCompact(project.dueDate) : '—' }}
                </span>
              </template>
              <template v-else-if="column.id === 'tags'">
                <span class="project-tags">
                  <UiTag
                    v-for="tagId in project.tagIds.slice(0, 2)"
                    :key="tagId"
                    :color="tagOf(tagId)?.color ?? 'slate'"
                  >
                    {{ tagOf(tagId)?.name }}
                  </UiTag>
                </span>
              </template>
              <template v-else>
                {{ formatDayCompact(project.updatedAt.slice(0, 10)) }}
              </template>
            </td>
          </tr>
        </tbody>
      </table>

      <p
        v-if="pagedGroups.every((group) => group.projects.length === 0)"
        class="project-table__empty"
      >
        没有符合条件的项目
      </p>
    </div>

    <footer class="project-footer">
      <span class="project-footer__count">共 {{ allProjects.length }} 个项目</span>
      <span class="module__toolbar-spacer"></span>
      <UiMenu v-if="groupBy === 'none'" align="end">
        <template #trigger="{ trigger, open }">
          <button v-bind="trigger" type="button" class="toolbar-button" :aria-expanded="open">
            每页 {{ pageSize }}
          </button>
        </template>
        <UiMenuItem
          v-for="size in [10, 20, 50]"
          :key="size"
          role="menuitemradio"
          :checked="pageSize === size"
          @select="setPageSize(size)"
        >
          <template #check><Check v-if="pageSize === size" /></template>
          每页 {{ size }}
        </UiMenuItem>
      </UiMenu>
      <div class="project-footer__pager">
        <UiIconButton
          :icon="ChevronLeft"
          label="上一页"
          size="sm"
          :disabled="page === 0"
          @click="setPage(page - 1)"
        />
        <span class="project-footer__page">{{ page + 1 }} / {{ pageCount }}</span>
        <UiIconButton
          :icon="ChevronRight"
          label="下一页"
          size="sm"
          :disabled="page >= pageCount - 1"
          @click="setPage(page + 1)"
        />
      </div>
    </footer>

    <ProjectCreateDialog />

    <UiDialog
      v-model:open="confirmingBulkDelete"
      title="删除所选项目？"
      :description="'将删除 ' + checkedIds.length + ' 个项目，项目下的任务会变成未归属。'"
      size="sm"
      :dismissable="false"
    >
      <template #footer>
        <UiButton variant="secondary" autofocus @click="confirmingBulkDelete = false"
          >取消</UiButton
        >
        <UiButton variant="danger" @click="confirmBulkDelete">删除项目</UiButton>
      </template>
    </UiDialog>
  </div>
</template>

<style>
.project-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
}

.project-table thead th {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
  height: var(--table-head-h);
  padding-inline: var(--table-cell-px);
  border-block-end: var(--hairline) solid var(--table-border);
  background: var(--table-head-bg);
  color: var(--table-head-fg);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  text-align: start;
  white-space: nowrap;
}

.project-table thead th:first-child {
  padding-inline-start: var(--page-pad);
}

.project-table thead th:last-child {
  padding-inline-end: var(--page-pad);
}

.project-table__sort {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
}

.project-table__sort:hover {
  color: var(--color-text-primary);
}

.project-table__sort-icon {
  width: 11px;
  height: 11px;
}

.project-row {
  height: var(--row-h);
}

.project-row td {
  padding-inline: var(--table-cell-px);
  border-block-end: var(--hairline) solid var(--table-border);
  font-size: var(--text-sm);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.project-row td:first-child {
  padding-inline-start: var(--page-pad);
}

.project-row td:last-child {
  padding-inline-end: var(--page-pad);
}

.project-row:hover {
  background: var(--row-bg-hover);
}

.project-row.is-selected {
  background: var(--row-bg-selected);
}

.project-table__check {
  text-align: center;
}

.project-name {
  display: inline-block;
  max-width: calc(100% - 44px);
  overflow: hidden;
  font-size: var(--text-md);
  text-overflow: ellipsis;
  vertical-align: bottom;
}

.project-row td[data-col='name'] .task-key {
  margin-inline-start: var(--space-3);
}

.project-status,
.project-owner,
.project-progress {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}

.project-progress {
  width: 100%;
}

.project-progress__text {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.project-tasks {
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.project-dates {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.project-tags {
  display: inline-flex;
  gap: var(--space-2);
  overflow: hidden;
}

.project-table__empty {
  padding: var(--space-10);
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}

.project-footer {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex: none;
  height: 38px;
  padding-inline: var(--page-pad);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-surface);
}

.project-footer__count {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.project-footer__pager {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.project-footer__page {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}
</style>
