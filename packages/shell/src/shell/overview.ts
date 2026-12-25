/**
 * 概览卡片的呈现定制：显隐与排序交给有序视图，改动即时落库
 *（app_kv 的 settings 键，走 service.overview）。概览页与设置面板只消费派生值，
 * 设置面板只调用动作。
 */
import { computed, ref } from 'vue'
import type { OverviewState } from '@workbench/contracts/appearance'
import type { ModuleId } from '@workbench/contracts/types'
import { service } from '@workbench/shell/data/service'
import { createOrderedView } from './ordered-view'
import { manifestById, moduleOverviewCards } from './registry'
import { enabledModules } from './state'
import type { ModuleOverviewCard } from './types'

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
  return moduleOverviewCards.value.filter((card) => enabled.has(card.moduleId))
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
    moduleTitle: manifestById.value.get(card.moduleId)?.title ?? card.moduleId,
    hidden: hidden.has(cardKey(card)),
  }))
})

/** 清空全部卡片定制：回到清单顺序并全部显示。 */
export function resetOverview(): void {
  cards.reset()
}
