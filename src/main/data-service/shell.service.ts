/** 外壳设置：外观、模块开关、布局与概览定制的写入口。 */
import type { Appearance, LayoutState, ModulesState, OverviewState } from '@shared/appearance'
import type { Settings } from '../settings'
import { applyAppearance } from '../window'

export class AppearanceService {
  constructor(private readonly settings: Settings) {}

  /** 写外观并立即同步给系统 UI（原生菜单、窗口底色）。 */
  set(patch: Partial<Appearance>): Appearance {
    const appearance = this.settings.setAppearance(patch)
    applyAppearance(appearance)
    return appearance
  }
}

export class ModulesService {
  constructor(private readonly settings: Settings) {}

  set(state: ModulesState): ModulesState {
    return this.settings.setModules(state)
  }
}

export class LayoutService {
  constructor(private readonly settings: Settings) {}

  set(patch: Partial<LayoutState>): LayoutState {
    return this.settings.setLayout(patch)
  }
}

export class OverviewService {
  constructor(private readonly settings: Settings) {}

  set(state: OverviewState): OverviewState {
    return this.settings.setOverview(state)
  }
}
