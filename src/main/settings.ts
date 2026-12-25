/** 外观、模块与概览的持久化：存 workbench.db 的 app_kv，建窗前同步读出。 */
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import {
  DEFAULT_APPEARANCE,
  DEFAULT_MODULES,
  DEFAULT_OVERVIEW,
  sanitizeAppearance,
  sanitizeLayout,
  sanitizeModules,
  sanitizeOverview,
  type Appearance,
  type LayoutState,
  type ModulesState,
  type OverviewState,
} from '@workbench/contracts/appearance'
import type { WorkbenchDb } from '@workbench/host/db'

interface Persisted {
  version: 1
  appearance: Appearance
  modules: ModulesState
  layout: LayoutState
  overview: OverviewState
}

const KEY = 'settings'

export class Settings {
  private state: Persisted

  /** userData 路径由组合根注入：本类不 import electron（ADR 0011、ADR 0012）。 */
  constructor(
    private readonly db: WorkbenchDb,
    private readonly userDataDir: string,
  ) {
    this.state = this.load()
  }

  private load(): Persisted {
    const fallback: Persisted = {
      version: 1,
      appearance: { ...DEFAULT_APPEARANCE },
      modules: { order: [...DEFAULT_MODULES.order], disabled: [...DEFAULT_MODULES.disabled] },
      layout: { sidebarWidth: null, inspectorWidth: null },
      overview: { ...DEFAULT_OVERVIEW },
    }
    const stored = this.db.kvGet(KEY)
    if (stored !== null) {
      try {
        const raw = JSON.parse(stored) as Partial<Persisted>
        return {
          version: 1,
          appearance: sanitizeAppearance(raw.appearance),
          modules: sanitizeModules(raw.modules),
          layout: sanitizeLayout(raw.layout),
          overview: sanitizeOverview(raw.overview),
        }
      } catch {
        // 库里的值坏了：继续走旧文件与默认值
      }
    }
    return this.importLegacyJson() ?? fallback
  }

  /** 首次启动：旧版 settings.json 迁进 app_kv，成功后删除旧文件。 */
  private importLegacyJson(): Persisted | null {
    const file = join(this.userDataDir, 'settings.json')
    if (!existsSync(file)) return null
    try {
      const raw = JSON.parse(readFileSync(file, 'utf8')) as Partial<Persisted>
      if (raw.version !== 1) return null
      const state: Persisted = {
        version: 1,
        appearance: sanitizeAppearance(raw.appearance),
        modules: sanitizeModules(raw.modules),
        layout: sanitizeLayout(raw.layout),
        overview: sanitizeOverview(raw.overview),
      }
      this.db.kvSet(KEY, JSON.stringify(state))
      unlinkSync(file)
      return state
    } catch {
      return null
    }
  }

  private persist(): void {
    this.db.kvSet(KEY, JSON.stringify(this.state))
  }

  initial(): {
    appearance: Appearance
    modules: ModulesState
    layout: LayoutState
    overview: OverviewState
  } {
    return structuredClone(this.state)
  }

  appearance(): Appearance {
    return structuredClone(this.state.appearance)
  }

  setAppearance(patch: Partial<Appearance>): Appearance {
    this.state.appearance = sanitizeAppearance({ ...this.state.appearance, ...patch })
    this.persist()
    return this.appearance()
  }

  modules(): ModulesState {
    return structuredClone(this.state.modules)
  }

  setModules(next: ModulesState): ModulesState {
    this.state.modules = sanitizeModules(next)
    this.persist()
    return this.modules()
  }

  overview(): OverviewState {
    return structuredClone(this.state.overview)
  }

  setOverview(next: OverviewState): OverviewState {
    this.state.overview = sanitizeOverview(next)
    this.persist()
    return this.overview()
  }
}
