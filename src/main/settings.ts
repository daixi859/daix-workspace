/** 外观与模块管理的持久化：存 workbench.db 的 app_kv，建窗前同步读出。 */
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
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
} from '@shared/appearance'
import type { WorkbenchDb } from './db'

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

  constructor(private readonly db: WorkbenchDb) {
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
    const file = join(app.getPath('userData'), 'settings.json')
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

  layout(): LayoutState {
    return structuredClone(this.state.layout)
  }

  setLayout(patch: Partial<LayoutState>): LayoutState {
    this.state.layout = sanitizeLayout({ ...this.state.layout, ...patch })
    this.persist()
    return this.layout()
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
