/**
 * 模块清单的启动校验：纯规则，不依赖 vue 与任何运行时状态。
 *
 * 单独成文件有两个理由：
 * 1. 规则本身值得单测，而 registry.ts 带着响应式容器，测它要拖进 vue；
 * 2. 清单是唯一声明，它自己的错误必须在启动时炸掉，不能留给导航栏静默滤掉。
 *
 * 不比对硬编码的模块全集——模块各自成包后契约包不认识它们（ADR 0012）。
 */
import type { ModuleId } from '@workbench/contracts/types'
import type { ModuleManifest } from './types'

/** 两个 locked 模块是外壳自带的能力，清单里必须存在。 */
export const REQUIRED_MODULES: readonly ModuleId[] = ['overview', 'settings']

export function assertManifests(list: readonly ModuleManifest[]): void {
  const byId = new Map(list.map((manifest) => [manifest.id, manifest]))
  for (const id of REQUIRED_MODULES) {
    if (!byId.has(id)) throw new Error('模块清单缺少 ' + id + '：到 src/renderer/modules.ts 登记')
    if (byId.get(id)?.locked !== true) {
      throw new Error('模块 ' + id + ' 必须声明 locked：外壳依赖它始终可用')
    }
  }
  if (byId.size !== list.length) throw new Error('模块清单里有重复的 id')
  for (const manifest of list) {
    for (const route of manifest.routes) {
      if (route.path.split('/')[1] !== manifest.id) {
        throw new Error(
          '模块 ' + manifest.id + ' 的路由必须以 /' + manifest.id + ' 开头：' + route.path,
        )
      }
    }
  }
}
