/** 注册表：收集模块清单，据此生成导航与路由。外壳不直接 import 任何模块。 */
import { MODULE_IDS, type ModuleId } from '@shared/types'
import { manifests } from '@renderer/modules'
import type { ModuleManifest } from './types'

function isModuleId(value: string | undefined): value is ModuleId {
  return value !== undefined && (MODULE_IDS as readonly string[]).includes(value)
}

export function moduleIdFromPath(path: string): ModuleId {
  const segment = path.split('/')[1]
  return isModuleId(segment) ? segment : 'overview'
}

export const manifestById = new Map<ModuleId, ModuleManifest>(manifests.map((m) => [m.id, m]))

/** 各模块注册的设置分区，带归属模块，供设置页按启用状态筛选。 */
export const moduleSettingSections = manifests.flatMap((manifest) =>
  (manifest.settingsSections ?? []).map((section) => ({ ...section, moduleId: manifest.id })),
)

/** 各模块注册的概览卡片，带归属模块，供概览页按启用状态筛选。 */
export const moduleOverviewCards = manifests.flatMap((manifest) =>
  (manifest.overviewCards ?? []).map((card) => ({ ...card, moduleId: manifest.id })),
)

export { manifests }
