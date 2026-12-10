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

/**
 * 清单是唯一声明，所以它自己的错误要在启动时炸掉，不能留给导航栏静默滤掉：
 * 漏登记模块、id 重复、路由首段与 id 对不上，都在这里一次查完。
 */
function assertManifests(): void {
  for (const id of MODULE_IDS) {
    if (!manifestById.has(id)) throw new Error('模块清单缺少 ' + id + '：到 modules/index.ts 登记')
  }
  if (manifestById.size !== manifests.length) throw new Error('模块清单里有重复的 id')
  for (const manifest of manifests) {
    for (const route of manifest.routes) {
      if (route.path.split('/')[1] !== manifest.id) {
        throw new Error(
          '模块 ' + manifest.id + ' 的路由必须以 /' + manifest.id + ' 开头：' + route.path,
        )
      }
    }
  }
}

// 顶层动作只读本文件自己的常量；不要在这里读 shell/state 的值（会踩到循环求值的 TDZ）
assertManifests()

/** `locked` 是清单声明的属性，外壳只读它，不按 id 硬编码。 */
export function isModuleLocked(id: ModuleId): boolean {
  return manifestById.get(id)?.locked === true
}

/** 各模块注册的设置分区，带归属模块，供设置页按启用状态筛选。 */
export const moduleSettingSections = manifests.flatMap((manifest) =>
  (manifest.settingsSections ?? []).map((section) => ({ ...section, moduleId: manifest.id })),
)

/** 各模块注册的概览卡片，带归属模块，供概览页按启用状态筛选。 */
export const moduleOverviewCards = manifests.flatMap((manifest) =>
  (manifest.overviewCards ?? []).map((card) => ({ ...card, moduleId: manifest.id })),
)

export { manifests }
