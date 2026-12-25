/** 代理条目的源主机工具：主进程 proxy-store 与渲染层 proxyState 共用一份。 */
import type { ProxyEntry } from './types'

/** scheme://host[:port]（对齐 CLI new URL().origin 的用途，轻量实现）。 */
export function originOf(url: string): string | null {
  const i = url.indexOf('://')
  if (i < 0) return null
  const rest = url.slice(i + 3)
  const end = rest.search(/[/?#]/)
  return url.slice(0, i + 3 + (end < 0 ? rest.length : end))
}

/** 从条目提取全部源主机；长的在前，保证「点击主机替换源」时先匹配更具体的主机。 */
export function extractHosts(entries: ProxyEntry[]): string[] {
  const set: string[] = []
  for (const entry of entries) {
    const origin = originOf(entry.value)
    if (origin && !set.includes(origin)) set.push(origin)
  }
  return set.sort((a, b) => b.length - a.length || a.localeCompare(b))
}
