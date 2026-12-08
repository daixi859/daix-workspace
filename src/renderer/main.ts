import '@fontsource-variable/inter'
import '@renderer/styles/index.css'

import { createApp } from 'vue'
import App from '@renderer/App.vue'
import { hydrate } from '@renderer/data/entities'
import { trackDevicePixelRatio } from '@renderer/lib/dom'
import { router } from '@renderer/router'
import { applyAppearance, appearance } from '@renderer/shell/state'

// 首帧之前先把外观写到根元素上，避免闪一下默认主题
applyAppearance(appearance.value)
trackDevicePixelRatio()

await hydrate()

createApp(App).use(router).mount('#app')
