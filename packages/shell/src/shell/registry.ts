/**
 * 注册表：收集模块清单，据此生成导航与路由。外壳不直接 import 任何模块。
 *
 * 清单由组合根通过 registerModules 交进来（ADR 0012 的依赖倒置）；登记必须在
 * 挂载应用之前完成，下面那些 computed 会在首次读取时看到它。
 */
import { computed, shallowRef } from 'vue'
import type { ModuleId } from '@workbench/contracts/types'
import { assertManifests } from './manifest-check.ts'
import type { ModuleManifest } from './types'

const registry = shallowRef<readonly ModuleManifest[]>([])

/**
 * 登记全部模块清单，只调用一次，由 src/renderer/modules.ts 给出。
 * 校验放在这里：清单来自外部，错误要在启动时炸掉，不能留给导航栏静默过滤。
 */
export function registerModules(list: readonly ModuleManifest[]): void {
  assertManifests(list)
  registry.value = [...list]
}

/** 已登记的清单；`router.ts` 在登记之后才读。 */
export function manifests(): readonly ModuleManifest[] {
  return registry.value
}

export const manifestById = computed(
  () => new Map<ModuleId, ModuleManifest>(registry.value.map((manifest) => [manifest.id, manifest])),
)

function isModuleId(value: string | undefined): value is ModuleId {
  return value !== undefined && registry.value.some((manifest) => manifest.id === value)
}

export function moduleIdFromPath(path: string): ModuleId {
  const segment = path.split('/')[1]
  return isModuleId(segment) ? segment : 'overview'
}

/** `locked` 是清单声明的属性，外壳只读它，不按 id 硬编码。 */
export function isModuleLocked(id: ModuleId): boolean {
  return manifestById.value.get(id)?.locked === true
}

/** 各模块注册的设置分区，带归属模块，供设置页按启用状态筛选。 */
export const moduleSettingSections = computed(() =>
  registry.value.flatMap((manifest) =>
    (manifest.settingsSections ?? []).map((section) => ({ ...section, moduleId: manifest.id })),
  ),
)

/** 各模块注册的概览卡片，带归属模块，供概览页按启用状态筛选。 */
export const moduleOverviewCards = computed(() =>
  registry.value.flatMap((manifest) =>
    (manifest.overviewCards ?? []).map((card) => ({ ...card, moduleId: manifest.id })),
  ),
)
