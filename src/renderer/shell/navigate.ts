/** 导航入口：模块清单在求值阶段不能 import 路由实例（会形成循环），
   所以由 router.ts 在创建路由后注入真正的跳转函数。 */
let handler: ((path: string) => void) | null = null

export function setNavigator(fn: (path: string) => void): void {
  handler = fn
}

export function navigate(path: string): void {
  handler?.(path)
}

export function currentPath(): string {
  return window.location.hash.replace(/^#/, '') || '/'
}
