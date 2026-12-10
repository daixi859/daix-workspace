export interface SelectOption {
  value: string
  label: string
  hint?: string
}

export type UiSortOrder = 'asc' | 'desc'

export interface UiTableColumn {
  /** 列标识：默认单元格取 row[key]，插槽名是 cell-<key> 与 header-<key> */
  key: string
  label?: string
  /** 列宽，写入 colgroup */
  width?: string
  align?: 'start' | 'center' | 'end'
  /** 表头出排序按钮，受控：配 sort-key / sort-order / @sort */
  sortable?: boolean
  /** 双击复制开关，覆盖表格级 copyable */
  copyable?: boolean
  headerClass?: string
  cellClass?: string
}
