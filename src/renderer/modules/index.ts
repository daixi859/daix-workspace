import type { ModuleManifest } from '@renderer/shell/types'
import { communityManifest } from './community/manifest'
import { crmManifest } from './crm/manifest'
import { docsManifest } from './docs/manifest'
import { overviewManifest } from './overview/manifest'
import { servicesManifest } from './services/manifest'
import { settingsManifest } from './settings/manifest'

/** 模块清单的收集处。新增模块只需要在这里加一项。 */
export const manifests: ModuleManifest[] = [
  overviewManifest,
  crmManifest,
  docsManifest,
  servicesManifest,
  communityManifest,
  settingsManifest,
]
