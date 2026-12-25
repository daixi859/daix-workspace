/** 外观：用户可调整的全部视觉维度。 */
import type { ModuleId } from './types'

export type ThemePreference = 'system' | 'light' | 'dark'
export type AccentId = 'celadon' | 'amber' | 'coral' | 'violet' | 'cobalt'
type DensityId = 'compact' | 'standard' | 'relaxed'
type RadiusId = 'sharp' | 'small' | 'medium' | 'large'
type FontScaleId = 90 | 100 | 110 | 125

export interface Appearance {
  theme: ThemePreference
  accent: AccentId
  density: DensityId
  radius: RadiusId
  fontScale: FontScaleId
  /** 界面字体栈，用户自填；空串 = 用默认栈。 */
  fontFamily: string
  /** 代码字体栈（日志、代码块等），用户自填；空串 = 用默认栈。 */
  fontMono: string
}

export const THEME_OPTIONS = [
  { id: 'system', label: '跟随系统' },
  { id: 'light', label: '亮色' },
  { id: 'dark', label: '暗色' },
] as const satisfies readonly { id: ThemePreference; label: string }[]

export const ACCENT_OPTIONS = [
  { id: 'celadon', label: '青瓷' },
  { id: 'amber', label: '琥珀' },
  { id: 'coral', label: '珊瑚' },
  { id: 'violet', label: '堇紫' },
  { id: 'cobalt', label: '钴蓝' },
] as const satisfies readonly { id: AccentId; label: string }[]

export const DENSITY_OPTIONS = [
  { id: 'compact', label: '紧凑' },
  { id: 'standard', label: '标准' },
  { id: 'relaxed', label: '宽松' },
] as const satisfies readonly { id: DensityId; label: string }[]

export const RADIUS_OPTIONS = [
  { id: 'sharp', label: '直角' },
  { id: 'small', label: '小' },
  { id: 'medium', label: '中' },
  { id: 'large', label: '大' },
] as const satisfies readonly { id: RadiusId; label: string }[]

export const FONT_SCALE_OPTIONS = [
  { id: 90, label: '90%' },
  { id: 100, label: '100%' },
  { id: 110, label: '110%' },
  { id: 125, label: '125%' },
] as const satisfies readonly { id: FontScaleId; label: string }[]

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'dark',
  accent: 'celadon',
  density: 'standard',
  radius: 'small',
  fontScale: 100,
  fontFamily: '',
  fontMono: '',
}

/**
 * 窗口底色，必须与 styles/tokens/semantic/color.css 里的 --color-bg-app 保持一致。
 * 主进程在建窗前用它避免首帧闪白。
 */
export const THEME_BACKGROUND = {
  dark: '#0f1113',
  light: '#eff0f2',
} as const

/** 模块管理：导航栏顺序与被禁用的模块。 */
export interface ModulesState {
  order: ModuleId[]
  disabled: ModuleId[]
}

/** 概览的呈现定制：卡片的显隐与顺序。 */
export interface OverviewState {
  /** 概览卡片键（模块:卡片）的完整顺序；缺的键按清单顺序补在后面 */
  cardOrder: string[]
  /** 隐藏的概览卡片键 */
  hiddenCards: string[]
}

/** 旧版面板宽度：只作为模块第一次打开时的默认值；null 表示用样式里的默认值。 */
export interface LayoutState {
  sidebarWidth: number | null
  inspectorWidth: number | null
}

export type PanelSide = 'sidebar' | 'inspector'

export const PANEL_LIMITS = {
  sidebar: [200, 400],
  inspector: [240, 480],
} as const satisfies Record<string, readonly [number, number]>

/**
 * 默认模块顺序为空：契约包不认识具体模块，初始顺序由外壳按清单收集顺序补出来
 * （修 ModulesState 时调用 pinEndpoints），见 ADR 0012。
 */
export const DEFAULT_MODULES: ModulesState = {
  order: [],
  disabled: [],
}

export const DEFAULT_OVERVIEW: OverviewState = {
  cardOrder: [],
  hiddenCards: [],
}

/** 建窗前同步读出的初始状态：外观、模块开关、旧版布局默认值与概览定制。 */
export interface InitialState {
  appearance: Appearance
  modules: ModulesState
  layout: LayoutState
  overview: OverviewState
}

const has = <T extends string | number>(list: readonly T[], value: unknown): value is T =>
  (list as readonly unknown[]).includes(value)

const GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'math',
])

/**
 * 清洗用户填写的字体栈（界面字体与代码字体共用）：逐段剥掉引号、反斜杠、分号等
 * 可能破坏 CSS 的字符，通用关键字保持原样，其余段包引号；总长不超过 120 字符。
 */
function sanitizeFontStack(input: unknown): string {
  if (typeof input !== 'string') return ''
  const out: string[] = []
  let total = 0
  for (const part of input.split(',')) {
    const name = part.replace(/["'\\;{}<>`]/g, '').trim()
    if (!name) continue
    const piece = GENERIC_FAMILIES.has(name.toLowerCase()) ? name.toLowerCase() : "'" + name + "'"
    if (total + piece.length + 2 > 120) break
    out.push(piece)
    total += piece.length + 2
  }
  return out.join(', ')
}

export function sanitizeAppearance(input: unknown): Appearance {
  const raw = (input ?? {}) as Partial<Record<keyof Appearance, unknown>>
  const theme = has(
    THEME_OPTIONS.map((o) => o.id),
    raw.theme,
  )
    ? raw.theme
    : DEFAULT_APPEARANCE.theme
  const accent = has(
    ACCENT_OPTIONS.map((o) => o.id),
    raw.accent,
  )
    ? raw.accent
    : DEFAULT_APPEARANCE.accent
  const density = has(
    DENSITY_OPTIONS.map((o) => o.id),
    raw.density,
  )
    ? raw.density
    : DEFAULT_APPEARANCE.density
  const radius = has(
    RADIUS_OPTIONS.map((o) => o.id),
    raw.radius,
  )
    ? raw.radius
    : DEFAULT_APPEARANCE.radius
  const fontScale = has(
    FONT_SCALE_OPTIONS.map((o) => o.id),
    raw.fontScale,
  )
    ? raw.fontScale
    : DEFAULT_APPEARANCE.fontScale
  return {
    theme,
    accent,
    density,
    radius,
    fontScale,
    fontFamily: sanitizeFontStack(raw.fontFamily),
    fontMono: sanitizeFontStack(raw.fontMono),
  }
}

export function sanitizeLayout(input: unknown): LayoutState {
  const raw = (input ?? {}) as Partial<Record<keyof LayoutState, unknown>>
  const num = (value: unknown, min: number, max: number): number | null =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(max, Math.max(min, Math.round(value)))
      : null
  return {
    sidebarWidth: num(raw.sidebarWidth, PANEL_LIMITS.sidebar[0], PANEL_LIMITS.sidebar[1]),
    inspectorWidth: num(raw.inspectorWidth, PANEL_LIMITS.inspector[0], PANEL_LIMITS.inspector[1]),
  }
}

/**
 * 只保证形状：契约包不知道有哪些模块，所以这里不判断 id 是否真的存在。
 * 已知清单由外壳在合并时补齐与过滤（registry 的 completeModules），见 ADR 0012。
 */
export function sanitizeModules(input: unknown): ModulesState {
  const raw = (input ?? {}) as Partial<Record<keyof ModulesState, unknown>>
  const ids = (value: unknown): ModuleId[] =>
    Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (id): id is ModuleId =>
                typeof id === 'string' && id.length > 0 && id.length <= 40,
            ),
          ),
        ]
      : []
  const order = ids(raw.order)
  const disabled = ids(raw.disabled).filter((id) => id !== 'overview' && id !== 'settings')
  return { order: pinEndpoints(order), disabled }
}

/**
 * 概览固定在最前、设置固定在最后，其余模块保持相对顺序排在中间。
 * 两个 locked 模块不在这里凭名字插入：order 为空时原样返回，由外壳按清单补齐。
 */
function pinEndpoints(order: ModuleId[]): ModuleId[] {
  if (order.length === 0) return order
  const middle = order.filter((id) => id !== 'overview' && id !== 'settings')
  return ['overview', ...middle, 'settings']
}

/**
 * 结构级清洗：卡片键是否有效只有渲染进程的注册表知道，
 * 主进程只保证形状，未知键由渲染侧合并清单时过滤。
 */
export function sanitizeOverview(input: unknown): OverviewState {
  const raw = (input ?? {}) as Partial<Record<keyof OverviewState, unknown>>
  const strings = (value: unknown): string[] =>
    Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (item): item is string =>
                typeof item === 'string' && item.length > 0 && item.length <= 120,
            ),
          ),
        ].slice(0, 128)
      : []
  return {
    cardOrder: strings(raw.cardOrder),
    hiddenCards: strings(raw.hiddenCards),
  }
}
