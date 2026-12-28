/**
 * 模块清单的收集处（组合根）：外壳不 import 任何模块，由这里登记（ADR 0012）。
 * 新增模块 = 新建一个包 + 在这里加一行。
 */
import type { ModuleManifest } from '@workbench/shell/shell/types'
import { overviewManifest, settingsManifest } from '@workbench/shell/modules'
import { gameDevManifest } from '@workbench/module-2dgd'
import { communityManifest } from '@workbench/module-community'
import { crmManifest } from '@workbench/module-crm'
import { docsManifest } from '@workbench/module-docs'
import { servicesManifest } from '@workbench/module-services'

/** 顺序即导航栏与设置页的初始顺序；用户调整后的顺序存在 app_kv 里。 */
export const manifests: ModuleManifest[] = [
  overviewManifest,
  crmManifest,
  docsManifest,
  servicesManifest,
  communityManifest,
  gameDevManifest,
  settingsManifest,
]
