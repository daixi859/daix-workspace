/** 通道规则：主进程与预加载共用。通道名由「命名空间 + 方法名」现算，不再落常量表。 */

/** 预加载启动时必须同步取的两个值：能力清单与初始状态。 */
export const BOOTSTRAP = {
  manifest: 'app:manifest',
  initial: 'app:initial',
} as const

/** camelCase → kebab-case：setCredentials → set-credentials，Log → log。 */
function kebab(name: string): string {
  return name.replace(/[A-Z]/g, (char) => '-' + char.toLowerCase()).replace(/^-/, '')
}

/** 请求通道：ns:method。 */
export function channel(ns: string, method: string): string {
  return ns + ':' + kebab(method)
}

/** 订阅方法名：onXxx（on 后面必须跟大写字母）。 */
export function isEvent(method: string): boolean {
  return /^on[A-Z]/.test(method)
}

/** isEvent 的类型版：与运行时同一口径，订阅判定的定义只在本文件。 */
export type IsEventMethod<M extends string> = M extends `on${infer Rest}`
  ? Rest extends ''
    ? false
    : Rest extends Capitalize<Rest>
      ? true
      : false
  : false

/** 事件通道：event 是裸事件名（onLog → log），ns:event:log。 */
export function eventChannel(ns: string, event: string): string {
  return ns + ':event:' + kebab(event)
}
