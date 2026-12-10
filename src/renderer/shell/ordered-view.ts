/**
 * 有序视图：一份登记项 + 用户排过的顺序 + 隐藏集合，合并、过滤、移动只写这一份。
 * 卡片与状态栏分组各自提供一个 adapter（登记项与键的格式不同），外壳只消费结果。
 */
import { computed, type ComputedRef } from 'vue'

/** 落库的两半：用户排过的键，和被隐藏的键。 */
export interface OrderState<K extends string = string> {
  order: K[]
  hidden: K[]
}

export interface OrderedView<T, K extends string = string> {
  /** 参与排序的全部项（含隐藏的）：排过的在前，没排过的按登记顺序补在后面。 */
  ordered: ComputedRef<T[]>
  /** 页面上要显示的子集：滤掉隐藏项。 */
  visible: ComputedRef<T[]>
  canMove(key: K, direction: -1 | 1): boolean
  move(key: K, direction: -1 | 1): void
  toggle(key: K, visible: boolean): void
  /** 清空这一栏的定制：回到登记顺序并全部显示。 */
  reset(): void
}

interface OrderedViewOptions<T, K extends string> {
  /** 当前可用的登记项：禁用模块的项不进来，保存时它们的旧键随之被丢弃。 */
  items: ComputedRef<T[]>
  keyOf: (item: T) => K
  state: ComputedRef<OrderState<K>>
  save: (next: OrderState<K>) => void
}

export function createOrderedView<T, K extends string = string>(
  options: OrderedViewOptions<T, K>,
): OrderedView<T, K> {
  const { items, keyOf, state, save } = options

  const ordered = computed<T[]>(() => {
    const byKey = new Map<K, T>(items.value.map((item) => [keyOf(item), item]))
    const used = new Set<K>()
    const result: T[] = []
    for (const key of state.value.order) {
      const item = byKey.get(key)
      if (item === undefined) continue
      result.push(item)
      used.add(key)
    }
    // 隐藏项也参与排序：重新显示时位置还在
    for (const item of items.value) {
      const key = keyOf(item)
      if (used.has(key)) continue
      result.push(item)
      used.add(key)
    }
    return result
  })

  const visible = computed<T[]>(() => {
    const hidden = new Set(state.value.hidden)
    return ordered.value.filter((item) => !hidden.has(keyOf(item)))
  })

  function keys(): K[] {
    return ordered.value.map(keyOf)
  }

  function canMove(key: K, direction: -1 | 1): boolean {
    const list = keys()
    const from = list.indexOf(key)
    const to = from + direction
    return from >= 0 && to >= 0 && to < list.length
  }

  function move(key: K, direction: -1 | 1): void {
    const list = keys()
    const from = list.indexOf(key)
    const to = from + direction
    if (from === -1 || to < 0 || to >= list.length) return
    const next = [...list]
    ;[next[from], next[to]] = [next[to], next[from]]
    save({ ...state.value, order: next })
  }

  function toggle(key: K, shown: boolean): void {
    const hidden = shown
      ? state.value.hidden.filter((candidate) => candidate !== key)
      : [...state.value.hidden, key]
    save({ ...state.value, hidden })
  }

  function reset(): void {
    save({ order: [], hidden: [] })
  }

  return { ordered, visible, canMove, move, toggle, reset }
}
