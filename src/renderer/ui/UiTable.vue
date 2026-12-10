<script setup lang="ts">
// 基础表格外观：统一表头排印、单元格内边距与行分隔线。
// 列结构（colgroup）与单元格内容仍由使用方写原生 thead/tbody/tr/td；
// 字号、表头底色等差异通过覆盖 --table-* 组件变量表达，不加属性。
// copyable：双击单元格把文本复制进剪贴板，以闪烁反馈；含交互控件的单元格不抢。
withDefaults(defineProps<{ copyable?: boolean }>(), { copyable: false })

let copiedTimer: number | undefined

function onDblClick(event: MouseEvent): void {
  const target = event.target as HTMLElement
  // 按钮与输入框里的双击是控件自己的事，不抢
  if (target.closest('button, input, select, textarea, label, a')) return
  const cell = target.closest<HTMLElement>('td, th')
  if (!cell || cell.querySelector('input, button, select, textarea')) return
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
</script>

<template>
  <table
    class="ui-table"
    :class="{ 'is-copyable': copyable }"
    :title="copyable ? '双击单元格复制内容' : undefined"
    @dblclick="onDblClick"
  >
    <slot />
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
