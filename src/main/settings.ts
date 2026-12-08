/** 外观与模块管理的持久化：存在用户目录的 settings.json，建窗前同步读出。 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'
import {
  DEFAULT_APPEARANCE,
  DEFAULT_MODULES,
  sanitizeAppearance,
  sanitizeModules,
  type Appearance,
  type ModulesState,
} from '@shared/appearance'

interface Persisted {
  version: 1
  appearance: Appearance
  modules: ModulesState
}

class Settings {
  private state: Persisted
  private readonly file: string

  constructor() {
    this.file = join(app.getPath('userData'), 'settings.json')
    this.state = this.load()
  }

  private load(): Persisted {
    const fallback: Persisted = {
      version: 1,
      appearance: { ...DEFAULT_APPEARANCE },
      modules: { order: [...DEFAULT_MODULES.order], disabled: [...DEFAULT_MODULES.disabled] },
    }
    try {
      if (!existsSync(this.file)) return fallback
      const raw = JSON.parse(readFileSync(this.file, 'utf8')) as Partial<Persisted>
      if (raw.version !== 1) return fallback
      return {
        version: 1,
        appearance: sanitizeAppearance(raw.appearance),
        modules: sanitizeModules(raw.modules),
      }
    } catch {
      return fallback
    }
  }

  private persist(): void {
    const tmp = `${this.file}.tmp`
    writeFileSync(tmp, JSON.stringify(this.state, null, 2))
    renameSync(tmp, this.file)
  }

  initial(): { appearance: Appearance; modules: ModulesState } {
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
}

export const settings = new Settings()
