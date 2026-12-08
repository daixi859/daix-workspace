/** 注册表：收集模块清单，据此生成导航、路由与命令。外壳不直接 import 任何模块。 */
import type { ModuleId } from '@shared/types'
import { manifests } from '@renderer/modules'
import type { ModuleManifest } from './types'

const KNOWN: ModuleId[] = ['overview', 'tasks', 'docs', 'projects', 'settings']

export function isModuleId(value: string | undefined): value is ModuleId {
  return value !== undefined && (KNOWN as string[]).includes(value)
}

export function moduleIdFromPath(path: string): ModuleId {
  const segment = path.split('/')[1]
  return isModuleId(segment) ? segment : 'overview'
}

export const manifestById = new Map<ModuleId, ModuleManifest>(manifests.map((m) => [m.id, m]))

export { manifests }
