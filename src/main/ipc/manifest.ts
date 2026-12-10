/** 从服务实例上取方法清单：只认原型上的方法，注入的依赖字段与 # 私有方法天然不在其中。 */
export function methodNames(instance: object): string[] {
  const names = new Set<string>()
  let proto: object | null = Object.getPrototypeOf(instance) as object | null
  while (proto && proto !== Object.prototype) {
    for (const name of Object.getOwnPropertyNames(proto)) {
      if (name === 'constructor') continue
      const descriptor = Object.getOwnPropertyDescriptor(proto, name)
      if (typeof descriptor?.value === 'function') names.add(name)
    }
    proto = Object.getPrototypeOf(proto) as object | null
  }
  return [...names]
}

/** 命名空间 → 方法名[]；预加载按这份清单现拼能力对象。 */
export function manifestOf(api: object): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  for (const [ns, instance] of Object.entries(api)) out[ns] = methodNames(instance as object)
  return out
}
