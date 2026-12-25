/**
 * 模块页左右面板的状态：按模块各存一份（ADR 0005 的模块级单例）。
 * 内存里保留 reactive 状态，localStorage 负责跨重启；旧版 settings.layout
 * 只作为模块第一次打开时的默认宽度，不再写回。
 */
import { reactive } from 'vue'
import { PANEL_LIMITS, type PanelSide } from '@workbench/contracts/appearance'
import { service } from '@workbench/shell/data/service'

export interface PanelState {
  sidebarOpen: boolean
  inspectorOpen: boolean
  sidebarWidth: number | null
  inspectorWidth: number | null
}

export interface Panels {
  state: PanelState
  toggleSidebar(): void
  toggleInspector(): void
  persist(): void
  beginResize(side: PanelSide, event: PointerEvent): void
}

const STORAGE_PREFIX = 'workbench:panels:'
const states = new Map<string, PanelState>()

function storageKey(moduleId: string): string {
  return STORAGE_PREFIX + moduleId
}

function clampNumber(side: PanelSide, value: number): number {
  const [min, max] = PANEL_LIMITS[side]
  return Math.min(max, Math.max(min, Math.round(value)))
}

function readWidth(side: PanelSide, value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? clampNumber(side, value) : null
}

function readPanels(moduleId: string): PanelState {
  const fallback: PanelState = {
    sidebarOpen: true,
    inspectorOpen: true,
    sidebarWidth: service.initial.layout.sidebarWidth,
    inspectorWidth: service.initial.layout.inspectorWidth,
  }
  try {
    const raw = localStorage.getItem(storageKey(moduleId))
    if (!raw) return fallback
    const saved = JSON.parse(raw) as Partial<PanelState>
    return {
      sidebarOpen:
        typeof saved.sidebarOpen === 'boolean' ? saved.sidebarOpen : fallback.sidebarOpen,
      inspectorOpen:
        typeof saved.inspectorOpen === 'boolean' ? saved.inspectorOpen : fallback.inspectorOpen,
      sidebarWidth: readWidth('sidebar', saved.sidebarWidth) ?? fallback.sidebarWidth,
      inspectorWidth: readWidth('inspector', saved.inspectorWidth) ?? fallback.inspectorWidth,
    }
  } catch {
    // localStorage 不可用或内容坏了：用默认值，本次会话仍会记住
    return fallback
  }
}

/** 同一个模块无论重挂载多少次，都拿到同一个响应式对象。 */
function getPanels(moduleId: string): PanelState {
  let state = states.get(moduleId)
  if (!state) {
    state = reactive(readPanels(moduleId))
    states.set(moduleId, state)
  }
  return state
}

function persist(moduleId: string): void {
  try {
    localStorage.setItem(storageKey(moduleId), JSON.stringify(getPanels(moduleId)))
  } catch {
    // 存不进去就只保留会话内的记忆
  }
}

/**
 * 拖动分隔条。用 pointer capture 接住窗口外的松手，
 * 否则 pointerup 丢失时宽度不落盘，user-select 也会残留。
 */
function beginResize(moduleId: string, side: PanelSide, event: PointerEvent): void {
  const handle = event.target as HTMLElement | null
  const host = handle?.parentElement
  if (!handle || !host) return
  event.preventDefault()

  const startX = event.clientX
  const startWidth = host.getBoundingClientRect().width
  const state = getPanels(moduleId)
  const pointerId = event.pointerId
  try {
    handle.setPointerCapture(pointerId)
  } catch {
    // 捕获不可用：仍靠 window 上的 pointerup 收尾
  }
  document.body.style.userSelect = 'none'

  const move = (moveEvent: PointerEvent): void => {
    if (moveEvent.pointerId !== pointerId) return
    const delta = side === 'sidebar' ? moveEvent.clientX - startX : startX - moveEvent.clientX
    const width = clampNumber(side, startWidth + delta)
    if (side === 'sidebar') state.sidebarWidth = width
    else state.inspectorWidth = width
  }

  let stopped = false
  const stop = (): void => {
    if (stopped) return
    stopped = true
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', stop)
    window.removeEventListener('pointercancel', stop)
    window.removeEventListener('blur', stop)
    handle.removeEventListener('lostpointercapture', stop)
    if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId)
    document.body.style.userSelect = ''
    persist(moduleId)
  }

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', stop)
  window.addEventListener('pointercancel', stop)
  window.addEventListener('blur', stop)
  handle.addEventListener('lostpointercapture', stop)
}

export function usePanels(moduleId: string): Panels {
  const state = getPanels(moduleId)
  return {
    state,
    toggleSidebar(): void {
      state.sidebarOpen = !state.sidebarOpen
      persist(moduleId)
    },
    toggleInspector(): void {
      state.inspectorOpen = !state.inspectorOpen
      persist(moduleId)
    },
    persist(): void {
      persist(moduleId)
    },
    beginResize(side, pointerEvent): void {
      beginResize(moduleId, side, pointerEvent)
    },
  }
}
