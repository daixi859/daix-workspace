/**
 * 外壳包入口：界面组件、外壳状态、数据入口与两个 locked 模块。
 * 包内其余路径仍可直接取（exports 的 "./*"），见 ADR 0012。
 */
export * from './shell/types.ts'
export * from './shell/registry.ts'
export * from './shell/router.ts'
export { navigate, setNavigator } from './shell/navigate.ts'
export { overviewManifest, settingsManifest } from './modules/index.ts'
