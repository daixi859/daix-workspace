<script setup lang="ts" generic="T">
// 数据驱动表格：columns 声明列、data 提供行，组件负责 colgroup、表头、
// 骨架行与空态的完整结构。单元格默认显示 row[key]，用 #cell-<key> 插槽
// 接管任意一格，#header-<key> 接管表头（可排序但表头另带按钮的列就这么做）。
// copyable：双击单元格把文本复制进剪贴板，以闪烁反馈；列级 copyable: false
// 可单独关掉一列，含交互控件的单元格不抢。loading 时渲染骨架行，
// 列宽与真实表一致，数据到了不跳动。排序是受控的：组件只出 @sort 事件。
import type { UiSortOrder, UiTableColumn } from './types'
import UiSkeleton from './UiSkeleton.vue'
import UiSortArrows from './UiSortArrows.vue'

const props = withDefaults(
  defineProps<{
    columns: UiTableColumn[]
    data: T[]
    /** 行 key：字段名或取 key 的函数，缺省用行号 */
    rowKey?: string | ((row: T) => string | number)
    copyable?: boolean
    loading?: boolean
    skeletonRows?: number
    /** 当前排序（受控）：与可排序列的 key 比对，null 表示未排序 */
    sort?: { key: string; order: UiSortOrder } | null
    rowClass?: (row: T, index: number) => string | Record<string, boolean> | undefined
  }>(),
  {
    rowKey: '',
    copyable: false,
    loading: false,
    skeletonRows: 4,
    sort: null,
  },
)

defineEmits<{ sort: [key: string] }>()

defineSlots<{
  [K in `cell-${string}`]?: (props: { row: T; index: number; value: unknown }) => unknown
} & { [K in `header-${string}`]?: (props: { column: UiTableColumn }) => unknown } & {
  empty?: () => unknown
  skeleton?: (props: { index: number; column: UiTableColumn }) => unknown
}>()

let copiedTimer: number | undefined

function onDblClick(event: MouseEvent): void {
  if (!props.copyable) return
  const target = event.target as HTMLElement
  // 按钮与输入框里的双击是控件自己的事，不抢
  if (target.closest('button, input, select, textarea, label, a')) return
  const cell = target.closest<HTMLElement>('td, th')
  if (!cell || cell.hasAttribute('data-nocopy')) return
  if (cell.querySelector('input, button, select, textarea')) return
  const text = (cell.textContent ?? '').trim()
  if (!text) return
  void navigator.clipboard.writeText(text).then(() => {
    cell.classList.remove('is-copied')
    // 读一次布局强制重排，连续双击同一格也能重启动画
    void cell.offsetWidth
    cell.classList.add('is-copied')
    window.clearTimeout(copiedTimer)
    copiedTimer = window.setTimeout(() => cell.classList.remove('is-copied'), 800)
  })
}

function keyOf(row: T, index: number): string | number {
  if (typeof props.rowKey === 'function') return props.rowKey(row)
  if (props.rowKey) return String(valueOf(row, props.rowKey) ?? index)
  return index
}

function valueOf(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key]
}

// 骨架条宽度按行与列错开，几行摆在一起不呆板
function skeletonWidth(rowIndex: number, colIndex: number): string {
  return 44 + ((rowIndex + colIndex) % 3) * 14 + '%'
}

function alignStyle(column: UiTableColumn): Record<string, string> | undefined {
  return column.align ? { 'text-align': column.align } : undefined
}

type SortAria = 'ascending' | 'descending' | undefined

function sortState(column: UiTableColumn): SortAria {
  if (!column.sortable || props.sort?.key !== column.key) return undefined
  return props.sort.order === 'desc' ? 'descending' : 'ascending'
}
</script>

<template>
  <table
    class="ui-table"
    :class="{ 'is-copyable': copyable }"
    :aria-busy="loading || undefined"
    :title="copyable ? '双击单元格复制内容' : undefined"
    @dblclick="onDblClick"
  >
    <colgroup>
      <col
        v-for="column in columns"
        :key="column.key"
        :style="column.width ? { width: column.width } : undefined"
      />
    </colgroup>
    <thead>
      <tr>
        <th
          v-for="column in columns"
          :key="column.key"
          :class="column.headerClass"
          :style="alignStyle(column)"
          :aria-sort="sortState(column)"
        >
          <slot :name="`header-${column.key}`" :column="column">
            <button
              v-if="column.sortable"
              type="button"
              class="ui-table__sort"
              :title="column.label ? `按${column.label}排序` : '排序'"
              @click="$emit('sort', column.key)"
            >
              {{ column.label }}
              <UiSortArrows :order="sort?.key === column.key ? sort.order : null" />
            </button>
            <template v-else>{{ column.label }}</template>
          </slot>
        </th>
      </tr>
    </thead>
    <!-- 加载中的骨架行：列宽与真实表一致，数据到了不跳动 -->
    <tbody v-if="loading" aria-hidden="true">
      <tr v-for="i in skeletonRows" :key="'sk' + i">
        <td
          v-for="(column, c) in columns"
          :key="column.key"
          :class="column.cellClass"
          data-nocopy
        >
          <slot name="skeleton" :index="i" :column="column">
            <UiSkeleton :width="skeletonWidth(i, c)" />
          </slot>
        </td>
      </tr>
    </tbody>
    <tbody v-else-if="data.length === 0 && $slots.empty">
      <tr class="ui-table__empty-row">
        <td :colspan="columns.length"><slot name="empty" /></td>
      </tr>
    </tbody>
    <tbody v-else>
      <tr v-for="(row, i) in data" :key="keyOf(row, i)" :class="rowClass?.(row, i)">
        <td
          v-for="column in columns"
          :key="column.key"
          :class="column.cellClass"
          :style="alignStyle(column)"
          :data-nocopy="column.copyable === false ? '' : undefined"
        >
          <slot :name="`cell-${column.key}`" :row="row" :index="i" :value="valueOf(row, column.key)">
            {{ valueOf(row, column.key) ?? '' }}
          </slot>
        </td>
      </tr>
    </tbody>
  </table>
</template>

<style>
.ui-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--table-font);
}

.ui-table th {
  padding: var(--table-cell-py) var(--table-cell-px);
  border-block-end: var(--hairline) solid var(--table-border);
  background: var(--table-head-bg);
  color: var(--table-head-fg);
  font-size: var(--table-head-font);
  font-weight: var(--weight-medium);
  text-align: start;
  white-space: nowrap;
}

.ui-table td {
  padding: var(--table-cell-py) var(--table-cell-px);
  border-block-end: var(--hairline) solid var(--table-border);
  vertical-align: middle;
}

/* 空态行：一条居中的提示，不画分隔线 */
.ui-table__empty-row td {
  padding-block: var(--space-10);
  border-block-end: 0;
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

/* 表头内嵌的图标按钮（整列复制这类）：跟在列名后面，与文字垂直居中 */
.ui-table th .ui-icon-button {
  margin-inline-start: var(--space-2);
  vertical-align: middle;
}

/* 排序按钮：样子与纯文字一致，激活列亮起并带方向箭头 */
.ui-table__sort {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.ui-table__sort:hover {
  color: var(--color-text-primary);
}

/* 复制成功的反馈：单元格闪一下强调色底，动画走完自然消退 */
.ui-table.is-copyable .is-copied {
  animation: ui-table-copied 800ms var(--ease-out);
}

@keyframes ui-table-copied {
  from {
    background: var(--accent-soft);
  }
  to {
    background: transparent;
  }
}
</style>