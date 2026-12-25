/**
 * 渲染侧能力面的拼装点（ADR 0012 的「能力面声明合并」）。
 *
 * 服务类分散在各包的 host 入口与组合根里，没有一个文件能 `typeof` 出全部
 * 命名空间。于是契约包声明一个空接口，各包用 `declare module` 增补自己的命名空间；
 * 类型改写逻辑（Surface）仍然只在这里写一遍，ADR 0010「没有第二份接口声明」不破。
 */
import type { InitialState } from './appearance'
import type { IsEventMethod } from './ipc'

/** 空接口：各包通过 declare module 往这里挂自己的命名空间类型。声明合并只能用 interface。 */
// oxlint-disable-next-line no-empty-object-type -- 空接口是声明合并的挂载点，不是疏漏
export interface WorkbenchNamespaces {}

/**
 * 一个命名空间在渲染侧的样子：公共方法经 invoke 走一趟，返回值一律变成 Promise；
 * on* 是订阅，原样保留（返回取消函数）。private / # 成员不进 keyof，自然被滤掉。
 */
export type Surface<T> = {
  [K in keyof T]: K extends string
    ? IsEventMethod<K> extends true
      ? T[K]
      : T[K] extends (...args: infer A) => infer R
        ? (...args: A) => Promise<Awaited<R>>
        : T[K]
    : T[K]
}

/** 渲染进程看到的能力面：平台信息与初始状态 + 各包挂上来的命名空间。 */
export type WorkbenchSurface = { platform: string; initial: InitialState } & {
  [N in keyof WorkbenchNamespaces]: Surface<WorkbenchNamespaces[N]>
}
