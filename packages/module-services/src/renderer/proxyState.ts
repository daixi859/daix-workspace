/** 代理配置状态：主机（源）切换、条目编辑、导入与同步。数据存 app_kv，自动保存。 */
import { ref } from 'vue'
import { service } from '@workbench/shell/data/service'
import { toast } from '@workbench/shell/shell/state'
import { extractHosts, originOf } from '@workbench/contracts/proxy'
import type { ProxyData, ProxyEntry } from '@workbench/contracts/types'

export const proxyData = ref<ProxyData>({ hosts: [], entries: [], selectedHostIndex: 0 })
export const addingHost = ref('')

let inited = false
export async function initProxy(): Promise<void> {
  if (inited) return
  inited = true
  proxyData.value = await service.proxy.load()
}

function save(): void {
  // 出 IPC 的必须是普通对象：响应式 Proxy 过不了结构化克隆
  void service.proxy.save({
    hosts: [...proxyData.value.hosts],
    entries: proxyData.value.entries.map((entry) => ({ ...entry })),
    selectedHostIndex: proxyData.value.selectedHostIndex,
  })
}

/** 点击主机 = 未锁定条目的源统一替换为该主机。 */
export function applyHost(index: number): void {
  const host = proxyData.value.hosts[index]
  if (!host) return
  for (const entry of proxyData.value.entries) {
    if (entry.locked) continue
    const origin = originOf(entry.value)
    if (origin) entry.value = host + entry.value.slice(origin.length)
  }
  proxyData.value.selectedHostIndex = index
  save()
}

export function addHost(): void {
  const host = addingHost.value.trim()
  addingHost.value = ''
  if (!host) return
  const origin = originOf(host) ?? host
  if (!proxyData.value.hosts.includes(origin)) proxyData.value.hosts.push(origin)
  save()
}

export function removeHost(index: number): void {
  proxyData.value.hosts.splice(index, 1)
  if (proxyData.value.selectedHostIndex >= proxyData.value.hosts.length) {
    proxyData.value.selectedHostIndex = Math.max(0, proxyData.value.hosts.length - 1)
  }
  save()
}

export function addEntry(): void {
  proxyData.value.entries.push({ key: '', value: '', locked: false })
  save()
}

export function removeEntry(index: number): void {
  proxyData.value.entries.splice(index, 1)
  save()
}

export function toggleLock(entry: ProxyEntry): void {
  entry.locked = !entry.locked
  save()
}

/** 输入框失焦即保存（输入过程中不落库，避免每个字符一次 IPC）。 */
export function saveOnEdit(): void {
  save()
}

/** 新增 / 删除条目后主机列表可能过时，手动从条目重建。 */
export function rebuildHosts(): void {
  const hosts = extractHosts(proxyData.value.entries)
  proxyData.value.hosts = hosts
  proxyData.value.selectedHostIndex = Math.min(
    proxyData.value.selectedHostIndex,
    Math.max(0, hosts.length - 1),
  )
  save()
}

export async function importFromProjects(): Promise<void> {
  const result = await service.proxy.importFromProjects()
  if (!result.ok || !result.data) {
    toast(result.message ?? '导入失败', 'danger')
    return
  }
  proxyData.value = result.data
  save()
  toast('已导入 ' + result.data.entries.length + ' 条', 'success')
}

export async function syncToProjects(): Promise<void> {
  save()
  const result = await service.proxy.sync()
  if (result.ok) toast('已同步到 ' + result.data + ' 个项目', 'success')
  else toast(result.message ?? '同步失败', 'danger')
}
