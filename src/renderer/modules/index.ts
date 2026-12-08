import type { ModuleManifest } from '@renderer/shell/types'
import { docsManifest } from './docs/manifest'
import { overviewManifest } from './overview/manifest'
import { projectsManifest } from './projects/manifest'
import { settingsManifest } from './settings/manifest'
import { tasksManifest } from './tasks/manifest'

/** 模块清单的收集处。新增模块只需要在这里加一项。 */
export const manifests: ModuleManifest[] = [
  overviewManifest,
  tasksManifest,
  docsManifest,
  projectsManifest,
  settingsManifest,
]
