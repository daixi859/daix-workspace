/** 外壳状态：外观、面板开关、提示条、模块管理。全部是模块级单例。 */
import { computed, ref } from 'vue'
import type { Appearance, LayoutState, ModulesState, PanelSide } from '@shared/appearance'
import { PANEL_LIMITS } from '@shared/appearance'
import type { ModuleId } from '@shared/types'
import { service } from '@renderer/data/service'

type ResolvedTheme = 'light' | 'dark'

const initial = service.initial

const appearance = ref<Appearance>({ ...initial.appearance })
const modules = ref<ModulesState>({
  order: [...initial.modules.order],
  disabled: [...initial.modules.disabled],
})

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
const systemDark = ref(darkQuery.matches)
darkQuery.addEventListener('change', (event) => {
  systemDark.value = event.matches
})

export const resolvedTheme = computed<ResolvedTheme>(() => {
  if (appearance.value.theme !== 'system') return appearance.value.theme
  return systemDark.value ? 'dark' : 'light'
})

/** 把外观写到根元素上。主题靠 <meta name="color-scheme"> 切换，由 CSS 的 :has() 映射回 color-scheme。 */
export function applyAppearance(next: Appearance): void {
  const root = document.documentElement
  root.dataset.accent = next.accent
  root.dataset.density = next.density
  root.dataset.radius = next.radius
  root.dataset.fontScale = String(next.fontScale)
  // 字体：用户栈在前，var() 引用样式表里的默认栈兜底；留空移除内联覆盖。
  if (next.fontFamily) {
    root.style.setProperty('--font-sans', next.fontFamily + ', var(--font-sans-default)')
  } else {
    root.style.removeProperty('--font-sans')
  }
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (meta) meta.content = next.theme === 'system' ? 'light dark' : next.theme
}

applyAppearance(appearance.value)

export { appearance }

export async function setAppearance(patch: Partial<Appearance>): Promise<void> {
  const optimistic = { ...appearance.value, ...patch }
  appearance.value = optimistic
  applyAppearance(optimistic)
  try {
    const saved = await service.appearance.set(patch)
    appearance.value = saved
    applyAppearance(saved)
  } catch {
    // 保存失败时保留界面上的选择，下次启动会回到已保存的值
  }
}

export function toggleTheme(): void {
  void setAppearance({ theme: resolvedTheme.value === 'dark' ? 'light' : 'dark' })
}

// ── 面板 ────────────────────────────────────────────────
export const sidebarCollapsed = ref(false)
export const inspectorOpen = ref(true)

/** 侧边栏与检查器的拖动宽度；null 表示用样式默认值。 */
export const layout = ref<LayoutState>({ ...initial.layout })

function setPanelWidth(side: PanelSide, width: number): void {
  layout.value = { ...layout.value, [side + 'Width']: width }
}

function persistPanelWidths(): void {
  service.layout.set({ ...layout.value }).then((saved) => {
    layout.value = saved
  })
}

/** 从分隔条开始拖动；拖动中实时更新，松手（或 pointercancel）后落库。 */
export function beginResize(side: PanelSide, event: PointerEvent): void {
  event.preventDefault()
  const host = (event.currentTarget as HTMLElement).parentElement
  if (!host) return
  const startX = event.clientX
  const startWidth = host.getBoundingClientRect().width
  const [min, max] = PANEL_LIMITS[side]
  document.body.style.userSelect = 'none'
  const move = (moveEvent: PointerEvent): void => {
    const delta = side === 'sidebar' ? moveEvent.clientX - startX : startX - moveEvent.clientX
    const width = Math.min(max, Math.max(min, Math.round(startWidth + delta)))
    setPanelWidth(side, width)
  }
  let stopped = false
  const stop = (): void => {
    if (stopped) return
    stopped = true
    window.removeEventListener('pointermove', move)
    document.body.style.userSelect = ''
    persistPanelWidths()
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', stop, { once: true })
  window.addEventListener('pointercancel', stop, { once: true })
}

export function toggleSidebar(): void {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

export function toggleInspector(): void {
  inspectorOpen.value = !inspectorOpen.value
}

// ── 提示条 ──────────────────────────────────────────────
interface Toast {
  id: number
  message: string
  tone: 'info' | 'success' | 'danger'
}

const toasts = ref<Toast[]>([])
let toastSeq = 0

export { toasts }

export function toast(message: string, tone: Toast['tone'] = 'info'): void {
  toastSeq += 1
  const id = toastSeq
  toasts.value = [...toasts.value, { id, message, tone }]
  window.setTimeout(() => dismissToast(id), 2600)
}

function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((item) => item.id !== id)
}

// ── 模块管理 ────────────────────────────────────────────
export { modules }

export function isModuleLocked(id: ModuleId): boolean {
  return id === 'overview' || id === 'settings'
}

export const enabledModules = computed<ModuleId[]>(() =>
  modules.value.order.filter((id) => !modules.value.disabled.includes(id)),
)

async function saveModules(next: ModulesState): Promise<void> {
  modules.value = next
  try {
    modules.value = await service.modules.set(next)
  } catch {
    // 保留界面上的选择
  }
}

export function setModuleEnabled(id: ModuleId, enabled: boolean): void {
  if (isModuleLocked(id)) return
  const disabled = enabled
    ? modules.value.disabled.filter((candidate) => candidate !== id)
    : [...modules.value.disabled, id]
  void saveModules({ order: [...modules.value.order], disabled })
}

/** 在可移动的模块之间上移或下移一位。 */
export function moveModule(id: ModuleId, direction: -1 | 1): void {
  if (isModuleLocked(id)) return
  const order = [...modules.value.order]
  const movable = order.filter((candidate) => !isModuleLocked(candidate))
  const from = movable.indexOf(id)
  const to = from + direction
  if (from === -1 || to < 0 || to >= movable.length) return
  const a = order.indexOf(id)
  const b = order.indexOf(movable[to])
  ;[order[a], order[b]] = [order[b], order[a]]
  void saveModules({ order, disabled: [...modules.value.disabled] })
}
