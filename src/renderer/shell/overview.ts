/**
 * 概览与状态栏的呈现定制：显隐与排序交给有序视图，改动即时落库
 *（app_kv 的 settings 键，走 service.overview）。概览页与状态栏只消费派生值，
 * 设置面板只调用动作。
 */
import { computed, ref, type ComputedRef } from 'vue'
import type { OverviewState } from '@shared/appearance'
import type { ModuleId } from '@shared/types'
import { service } from '@renderer/data/service'
import { createOrderedView } from './ordered-view'
import { manifestById, moduleOverviewCards, manifests } from './registry'
import { enabledModules } from './state'
import type { ModuleManifest, ModuleOverviewCard, StatusItem } from './types'

const overview = ref<OverviewState>(cloneState(service.initial.overview))
export { overview }

/**
 * IPC 只收纯数据：reactive 代理与 IPC 返回的跨上下文对象都过不了结构化克隆，
 * 进出各重建一次普通数组与对象（ADR 0009）。
 */
function cloneState(state: OverviewState): OverviewState {
  return {
    cardOrder: [...state.cardOrder],
    hiddenCards: [...state.hiddenCards],
    statusOrder: [...state.statusOrder],
    hiddenStatus: [...state.hiddenStatus],
  }
}

let saveSeq = 0

async function saveOverview(next: OverviewState): Promise<void> {
  const seq = ++saveSeq
  overview.value = cloneState(next)
  try {
    const saved = cloneState(await service.overview.set(cloneState(next)))
    // 只认最后一次请求的响应：连点时先发后到的响应会把界面拨回旧值
    if (seq === saveSeq) overview.value = saved
  } catch {
    // 保存失败时保留界面上的选择，下次启动会回到已保存的值
  }
}

/** 动作层构造 next：当前定制的纯副本打一个补丁，不把对象级展开留到边界上。 */
function nextState(patch: Partial<OverviewState>): OverviewState {
  return { ...cloneState(overview.value), ...patch }
}

/** 卡片键：模块:卡片，持久化与隐藏清单都以它为粒度。 */
type RegisteredCard = ModuleOverviewCard & { moduleId: ModuleId }

function cardKey(card: RegisteredCard): string {
  return card.moduleId + ':' + card.id
}

/** 启用模块注册的卡片就是卡片视图的登记项；禁用模块的卡片不参与排序。 */
const enabledCards = computed<RegisteredCard[]>(() => {
  const enabled = new Set(enabledModules.value)
  return moduleOverviewCards.filter((card) => enabled.has(card.moduleId))
})

export const cards = createOrderedView<RegisteredCard>({
  items: enabledCards,
  keyOf: cardKey,
  state: computed(() => ({
    order: overview.value.cardOrder,
    hidden: overview.value.hiddenCards,
  })),
  save: (next) => void saveOverview(nextState({ cardOrder: next.order, hiddenCards: next.hidden })),
})

/** 概览页栅格：滤掉用户隐藏的卡片。 */
export const overviewCards = cards.visible

export interface OverviewCardRow {
  key: string
  label: string
  moduleTitle: string
  hidden: boolean
}

/** 概览设置面板的卡片行：含隐藏的，便于重新打开。 */
export const overviewCardRows = computed<OverviewCardRow[]>(() => {
  const hidden = new Set(overview.value.hiddenCards)
  return cards.ordered.value.map((card) => ({
    key: cardKey(card),
    label: card.label,
    moduleTitle: manifestById.get(card.moduleId)?.title ?? card.moduleId,
    hidden: hidden.has(cardKey(card)),
  }))
})

/** 有状态栏条目声明的启用模块就是状态栏视图的登记项，键是模块 id。 */
type StatusManifest = ModuleManifest & { status: () => StatusItem[] }
const enabledStatus = computed<StatusManifest[]>(() =>
  manifests.filter(
    (manifest): manifest is StatusManifest =>
      enabledModules.value.includes(manifest.id) && manifest.status !== undefined,
  ),
)

export const statusViews = createOrderedView<StatusManifest, ModuleId>({
  items: enabledStatus,
  keyOf: (manifest) => manifest.id,
  state: computed(() => ({
    order: overview.value.statusOrder,
    hidden: overview.value.hiddenStatus,
  })),
  save: (next) =>
    void saveOverview(nextState({ statusOrder: next.order, hiddenStatus: next.hidden })),
})

export interface StatusBarGroup {
  id: ModuleId
  title: string
  items: StatusItem[]
}

/**
 * 状态栏的全局配置视图：滤掉被隐藏的模块分组。status() 在这里调用，
 * 模块状态的响应式依赖被跟踪。
 */
export const statusGroups = computed<StatusBarGroup[]>(() =>
  statusViews.visible.value.map((manifest) => ({
    id: manifest.id,
    title: manifest.title,
    items: manifest.status(),
  })),
)

/**
 * 状态栏按页面区分：概览页平铺全部启用模块的条目（显隐与顺序由概览设置管），
 * 其他页面只显示当前模块自己的条目，原始展示、不受配置影响。
 */
export function statusBarGroups(
  active: ComputedRef<ModuleManifest | null>,
): ComputedRef<StatusBarGroup[]> {
  return computed(() => {
    const current = active.value
    if (current && current.id !== 'overview') {
      return current.status
        ? [{ id: current.id, title: current.title, items: current.status() }]
        : []
    }
    return statusGroups.value
  })
}

export interface StatusBarRow {
  id: ModuleId
  title: string
  hidden: boolean
}

/** 概览设置面板的状态栏行：含隐藏的，便于重新打开。 */
export const statusBarRows = computed<StatusBarRow[]>(() => {
  const hidden = new Set(overview.value.hiddenStatus)
  return statusViews.ordered.value.map((manifest) => ({
    id: manifest.id,
    title: manifest.title,
    hidden: hidden.has(manifest.id),
  }))
})

/** 清空全部定制：卡片与状态栏回到清单顺序并全部显示。 */
export function resetOverview(): void {
  cards.reset()
  statusViews.reset()
}
