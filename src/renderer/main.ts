import '@fontsource-variable/inter'
import '@workbench/shell/styles/index.css'
// 模块专属的组件变量：@layer 顺序由 shell 唯一给出，这里只是把模块那一层拼进来（ADR 0012）
import '@workbench/module-community/styles'
import '@workbench/module-2dgd/styles'

import { createApp } from 'vue'
import App from '@renderer/App.vue'
import { hydrate } from '@workbench/shell/data/entities'
import { trackDevicePixelRatio } from '@renderer/lib/dom'
import { manifests } from '@renderer/modules'
import { registerModules } from '@workbench/shell/shell/registry'
import { createAppRouter } from '@workbench/shell/shell/router'
import { registerModuleIds, applyAppearance, appearance } from '@workbench/shell/shell/state'

// 组合根：外壳不认识具体模块，清单与 id 都在这里交进去（ADR 0012）
registerModules(manifests)
registerModuleIds(manifests.map((manifest) => manifest.id))

// 首帧之前先把外观写到根元素上，避免闪一下默认主题
applyAppearance(appearance.value)
trackDevicePixelRatio()

await hydrate()

createApp(App).use(createAppRouter()).mount('#app')
