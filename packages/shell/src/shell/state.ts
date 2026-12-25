/** 外壳状态：外观、提示条、模块管理。全部是模块级单例；面板开关跟着模块走。 */
import { computed, ref } from 'vue'
import type { Appearance, ModulesState } from '@workbench/contracts/appearance'
import type { ModuleId } from '@workbench/contracts/types'
import { service } from '@workbench/shell/data/service'
import { alignModules } from './align.ts'

type ResolvedTheme = 'light' | 'dark'

const initial = service.initial

const appearance = ref<Appearance>({ ...initial.appearance })

const storedModules: ModulesState = {
  order: [...initial.modules.order],
  disabled: [...initial.modules.disabled],
}

const modules = ref<ModulesState>(storedModules)
let knownModuleIds: readonly string[] = []

/**
 * 组合根在挂载应用前调用一次：登记全部模块 id，并把存下来的顺序补齐/过滤。
 * 契约包的 sanitizeModules 只保证形状，不知道有哪些模块（ADR 0012）。
 */
export function registerModuleIds(ids: readonly string[]): void {
  knownModuleIds = ids
  modules.value = alignModules(modules.value, ids)
}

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
  applyFont(root, '--font-sans', '--font-sans-default', next.fontFamily)
  applyFont(root, '--font-mono', '--font-mono-default', next.fontMono)
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (meta) meta.content = next.theme === 'system' ? 'light dark' : next.theme
}

function applyFont(root: HTMLElement, property: string, fallback: string, stack: string): void {
  if (stack) root.style.setProperty(property, stack + ', var(' + fallback + ')')
  else root.style.removeProperty(property)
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

export const enabledModules = computed<ModuleId[]>(() =>
  modules.value.order.filter((id) => !modules.value.disabled.includes(id)),
)

/** 写回顺序与禁用清单；模块动作（module-actions）与设置页共用。 */
export async function saveModules(next: ModulesState): Promise<void> {
  modules.value = alignModules(next, knownModuleIds)
  try {
    modules.value = alignModules(await service.modules.set(next), knownModuleIds)
  } catch {
    // 保留界面上的选择
  }
}
