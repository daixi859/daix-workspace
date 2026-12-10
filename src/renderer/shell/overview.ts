/**
 * 概览与状态栏的呈现定制：显隐与排序在这里合并成派生序列，
 * 改动即时落库（app_kv 的 settings 键，走 service.overview）。
 * 概览页与状态栏只消费派生值，设置面板只调用动作。
 */
import { computed, ref, type ComputedRef } from 'vue'
import type { OverviewState } from '@shared/appearance'
import type { ModuleId } from '@shared/types'
import { service } from '@renderer/data/service'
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

async function saveOverview(next: OverviewState): Promise<void> {
  overview.value = cloneState(next)
  try {
    overview.value = cloneState(await service.overview.set(cloneState(next)))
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

/**
 * 启用模块注册的全部卡片：先按用户排过的顺序，没排过的按清单顺序补在后面。
 * 隐藏的卡片也参与排序，重新显示时位置还在。
 */
const orderedCards = computed<RegisteredCard[]>(() => {
  const enabled = new Set(enabledModules.value)
  const known = moduleOverviewCards.filter((card) => enabled.has(card.moduleId))
  const byKey = new Map(known.map((card) => [cardKey(card), card]))
  const ordered = overview.value.cardOrder
    .map((key) => byKey.get(key))
    .filter((card): card is RegisteredCard => card !== undefined)
  for (const card of known) {
    if (!ordered.includes(card)) ordered.push(card)
  }
  return ordered
})

/** 概览页栅格：滤掉用户隐藏的卡片。 */
export const overviewCards = computed(() =>
  orderedCards.value.filter((card) => !overview.value.hiddenCards.includes(cardKey(card))),
)

export interface OverviewCardRow {
  key: string
  label: string
  moduleTitle: string
  hidden: boolean
}

/** 概览设置面板的卡片行：含隐藏的，便于重新打开。 */
export const overviewCardRows = computed<OverviewCardRow[]>(() =>
  orderedCards.value.map((card) => ({
    key: cardKey(card),
    label: card.label,
    moduleTitle: manifestById.get(card.moduleId)?.title ?? card.moduleId,
    hidden: overview.value.hiddenCards.includes(cardKey(card)),
  })),
)

/** 有状态栏条目声明的启用模块：先按用户顺序，没排过的按清单顺序补在后面。 */
type StatusManifest = ModuleManifest & { status: () => StatusItem[] }
const orderedStatusManifests = computed<StatusManifest[]>(() => {
  const known = manifests.filter(
    (manifest): manifest is StatusManifest =>
      enabledModules.value.includes(manifest.id) && manifest.status !== undefined,
  )
  const byId = new Map(known.map((manifest) => [manifest.id, manifest]))
  const ordered = overview.value.statusOrder
    .map((id) => byId.get(id))
    .filter((manifest): manifest is StatusManifest => manifest !== undefined)
  for (const manifest of known) {
    if (!ordered.includes(manifest)) ordered.push(manifest)
  }
  return ordered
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
  orderedStatusManifests.value
    .filter((manifest) => !overview.value.hiddenStatus.includes(manifest.id))
    .map((manifest) => ({ id: manifest.id, title: manifest.title, items: manifest.status() })),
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
export const statusBarRows = computed<StatusBarRow[]>(() =>
  orderedStatusManifests.value.map((manifest) => ({
    id: manifest.id,
    title: manifest.title,
    hidden: overview.value.hiddenStatus.includes(manifest.id),
  })),
)

export function setCardVisible(key: string, visible: boolean): void {
  const hiddenCards = visible
    ? overview.value.hiddenCards.filter((candidate) => candidate !== key)
    : [...overview.value.hiddenCards, key]
  void saveOverview(nextState({ hiddenCards }))
}

export function moveCard(key: string, direction: -1 | 1): void {
  const keys = orderedCards.value.map((card) => cardKey(card))
  const from = keys.indexOf(key)
  const to = from + direction
  if (from === -1 || to < 0 || to >= keys.length) return
  const next = [...keys]
  ;[next[from], next[to]] = [next[to], next[from]]
  // cardOrder 只记启用模块的卡片：禁用模块的键被丢弃，重新启用后按清单顺序排后面
  void saveOverview(nextState({ cardOrder: next }))
}

export function setStatusVisible(id: ModuleId, visible: boolean): void {
  const hiddenStatus = visible
    ? overview.value.hiddenStatus.filter((candidate) => candidate !== id)
    : [...overview.value.hiddenStatus, id]
  void saveOverview(nextState({ hiddenStatus }))
}

export function moveStatusGroup(id: ModuleId, direction: -1 | 1): void {
  const ids = orderedStatusManifests.value.map((manifest) => manifest.id)
  const from = ids.indexOf(id)
  const to = from + direction
  if (from === -1 || to < 0 || to >= ids.length) return
  const next = [...ids]
  ;[next[from], next[to]] = [next[to], next[from]]
  void saveOverview(nextState({ statusOrder: next }))
}

/** 清空全部定制：卡片与状态栏回到清单顺序并全部显示。 */
export function resetOverview(): void {
  void saveOverview({ cardOrder: [], hiddenCards: [], statusOrder: [], hiddenStatus: [] })
}
