/** 服务管理模块状态：内置响应式（ADR 0005）；取数与改数只走数据服务。 */
import { computed, ref } from 'vue'
import { service } from '@workbench/shell/data/service'
import { toast } from '@workbench/shell/shell/state'
import type { StatusItem } from '@workbench/shell/shell/types'
import { PLM_VERSIONS } from '@workbench/contracts/types'
import type {
  ListeningPort,
  PlmVersion,
  PlmVersionState,
  Service,
  ServiceStats,
  ServicesState,
  ServicesTab,
} from '@workbench/contracts/types'
import { mergeLog } from '@workbench/contracts/log'
import { parseAnsi, type AnsiSegment } from './ansi'

/** 渲染层的一条日志：着色段解析一次，替换/追加由 progressive 决定。 */
export interface LogEntry {
  msg: string
  segments: AnsiSegment[]
  /** 覆盖式刷新段（进度条）：下一条同类日志原地替换它。 */
  progressive: boolean
}

function emptySlot(): PlmVersionState {
  return { currentServiceKey: '', selectedServiceKeys: [] }
}

function emptySlots(): Record<PlmVersion, PlmVersionState> {
  const slots = {} as Record<PlmVersion, PlmVersionState>
  for (const version of PLM_VERSIONS) slots[version] = emptySlot()
  return slots
}

// ── 模块界面状态 ────────────────────────────────────────

export const tab = ref<ServicesTab>('logs')
export const version = ref<PlmVersion>('v20')
export const services = ref<Service[]>([])
export const currentKey = ref('')
export const running = ref<Set<string>>(new Set())
export const compiling = ref<Set<string>>(new Set())
export const nginxRunning = ref(false)
export const nginxBusy = ref(false)
export const stats = ref<ServiceStats>({ cpu: 0, mem: 0 })
export const ports = ref<ListeningPort[]>([])
export const portsBusy = ref(false)

/** 每个版本槽位的选中状态；切换版本时互不覆盖。 */
const slots = ref<Record<PlmVersion, PlmVersionState>>(emptySlots())

/** 各服务的日志缓冲（渲染层镜像；主进程另有环形缓冲可整体拉取）。 */
const logBuffers = ref(new Map<string, LogEntry[]>())

export const currentService = computed(() =>
  services.value.find((svc) => svc.serviceKey === currentKey.value),
)
export const currentLogs = computed<LogEntry[]>(() => logBuffers.value.get(currentKey.value) ?? [])
export const runningCount = computed(() => running.value.size)
export const selectedCount = computed(() => services.value.filter((svc) => svc.selected).length)

/** 模块状态栏条目：运行数、选中数与本机资源占用。 */
export const status = computed<StatusItem[]>(() => [
  {
    text: runningCount.value + ' 运行 / ' + services.value.length + ' 服务',
    tone: runningCount.value > 0 ? 'accent' : 'default',
  },
  { text: selectedCount.value + ' 已选', tone: 'muted' },
  {
    text: 'CPU ' + Math.round(stats.value.cpu) + '% · 内存 ' + Math.round(stats.value.mem) + '%',
    tone: 'muted',
  },
])

/** 按项目分组（列表已按项目/名称排序，连续折叠即可）。 */
export const grouped = computed(() => {
  const groups: { project: string; items: Service[] }[] = []
  for (const svc of services.value) {
    const project = svc.project ?? ''
    const last = groups[groups.length - 1]
    if (last && last.project === project) last.items.push(svc)
    else groups.push({ project, items: [svc] })
  }
  return groups
})

function cacheSlot(): void {
  slots.value = {
    ...slots.value,
    [version.value]: {
      currentServiceKey: currentKey.value,
      selectedServiceKeys: services.value
        .filter((svc) => svc.selected)
        .map((svc) => svc.serviceKey),
    },
  }
}

function persist(): void {
  // 落库前先重算槽位：toggleSelect/setCurrent 改的是列表与 currentKey，
  // 不重算就会把旧快照写进 app_kv，重启后勾选与当前行丢失（对齐基准的 cacheVersion 时机）。
  cacheSlot()
  // 出 IPC 的必须是普通对象：响应式 Proxy 过不了结构化克隆
  const plainSlot = (slot: PlmVersionState): PlmVersionState => ({
    currentServiceKey: slot.currentServiceKey,
    selectedServiceKeys: [...slot.selectedServiceKeys],
  })
  const versions = {} as Record<PlmVersion, PlmVersionState>
  for (const v of PLM_VERSIONS) versions[v] = plainSlot(slots.value[v])
  const state: ServicesState = {
    version: version.value,
    tab: tab.value,
    versions,
  }
  void service.services.saveState(state)
}

async function scan(): Promise<boolean> {
  let list: Service[]
  try {
    list = await service.services.scan(version.value)
  } catch (error) {
    // 主进程扫描抛错（如后端配置文件读不了）时保留旧列表，只提示，不清空
    toast('扫描服务失败：' + (error instanceof Error ? error.message : String(error)), 'danger')
    return false
  }
  const slot = slots.value[version.value]
  const selected = new Set(slot.selectedServiceKeys)
  for (const svc of list) svc.selected = selected.has(svc.serviceKey)
  services.value = list
  const keep = list.some((svc) => svc.serviceKey === slot.currentServiceKey)
  currentKey.value = keep ? slot.currentServiceKey : (list[0]?.serviceKey ?? '')
  for (const svc of list)
    if (!logBuffers.value.has(svc.serviceKey)) logBuffers.value.set(svc.serviceKey, [])
  persist()
  if (version.value === 'v20-backend') await refreshNginx()
  return true
}

export async function switchVersion(next: PlmVersion): Promise<void> {
  if (version.value === next) return
  cacheSlot()
  version.value = next
  await scan()
}

export async function refresh(): Promise<void> {
  const keep = currentKey.value
  cacheSlot()
  if (!(await scan())) return
  if (!services.value.some((svc) => svc.serviceKey === keep)) {
    currentKey.value = services.value[0]?.serviceKey ?? ''
    persist()
  }
}

export function setTab(next: ServicesTab): void {
  if (tab.value === next) return
  tab.value = next
  persist()
}

export function setCurrent(key: string): void {
  if (currentKey.value === key) return
  currentKey.value = key
  persist()
}

export function toggleSelect(svc: Service): void {
  svc.selected = !svc.selected
  services.value = [...services.value]
  persist()
}

export async function startService(svc: Service): Promise<void> {
  const key = svc.serviceKey
  if (running.value.has(key) || compiling.value.has(key)) return
  running.value = new Set([...running.value, key])
  // 上一次运行的进度行固定下来，新进度条不再覆盖它
  for (const entry of logBuffers.value.get(key) ?? []) entry.progressive = false
  // svc 常是列表里的响应式对象，先拍平再过 IPC
  const result = await service.services.start({ ...svc })
  if (!result.ok) {
    running.value = new Set([...running.value].filter((candidate) => candidate !== key))
    appendLog(key, '启动失败：' + (result.message ?? '未知错误'))
    toast(result.message ?? '启动失败', 'danger')
  }
}

export function startSelected(): void {
  for (const svc of services.value) {
    if (svc.selected && !compiling.value.has(svc.serviceKey)) void startService(svc)
  }
}

export async function compileService(svc: Service): Promise<void> {
  const key = svc.serviceKey
  if (compiling.value.has(key) || running.value.has(key)) return
  compiling.value = new Set([...compiling.value, key])
  try {
    const result = await service.services.compile({ ...svc })
    // 失败明细由主进程写进同一服务日志，这里只弹提示，避免同一次失败记两行
    if (!result.ok) toast(result.message ?? '编译失败', 'danger')
  } finally {
    compiling.value = new Set([...compiling.value].filter((candidate) => candidate !== key))
  }
}

/** 查询本地 nginx 状态；仅 v20 后端视图使用。 */
export async function refreshNginx(): Promise<void> {
  try {
    nginxRunning.value = await service.services.nginxRunning()
  } catch {
    nginxRunning.value = false
  }
}

/** 开关本地 nginx；操作后按主进程实际状态回填，失败弹提示。 */
export async function toggleNginx(next: boolean): Promise<void> {
  if (nginxBusy.value) return
  nginxBusy.value = true
  nginxRunning.value = next
  try {
    const result = next ? await service.services.startNginx() : await service.services.stopNginx()
    if (!result.ok) toast(result.message ?? 'Nginx 操作失败', 'danger')
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Nginx 操作失败', 'danger')
  } finally {
    await refreshNginx()
    nginxBusy.value = false
  }
}

/** 读三个版本的服务端口里正在监听的那些。 */
export async function refreshPorts(): Promise<void> {
  portsBusy.value = true
  try {
    ports.value = await service.services.ports()
  } catch (error) {
    toast('读取端口失败：' + (error instanceof Error ? error.message : String(error)), 'danger')
  } finally {
    portsBusy.value = false
  }
}

/** 结束占用端口的进程，然后按真实端口重新拉取。 */
export async function killPort(pid: number): Promise<void> {
  const result = await service.services.killProcess(pid)
  if (!result.ok) toast(result.message ?? '关闭进程失败', 'danger')
  // taskkill 返回后进程还要一会儿才真正退出，等一下再拉，免得刚关掉的行还在列表里
  await new Promise((resolve) => setTimeout(resolve, 300))
  await refreshPorts()
}

export async function stopService(key: string): Promise<void> {
  if (!running.value.has(key)) return
  running.value = new Set([...running.value].filter((candidate) => candidate !== key))
  await service.services.stop(key)
}

export async function stopAll(): Promise<void> {
  running.value = new Set()
  await service.services.stopAll()
}

export function appendLog(key: string, msg: string, progressive = false): void {
  const list = logBuffers.value.get(key) ?? []
  const entry: LogEntry = { msg, segments: parseAnsi(msg), progressive }
  mergeLog(list, entry, progressive)
  logBuffers.value.set(key, list)
}

export function clearCurrentLogs(): void {
  logBuffers.value.set(currentKey.value, [])
}

/**
 * 模块初始化：恢复持久化状态、接事件推送、开资源采样轮询。
 * 模块视图挂载时调用一次；监听器随应用生命周期存活，与 daix-gui 一致。
 */
let inited = false
export async function initServices(): Promise<void> {
  if (inited) return
  inited = true
  const saved = await service.services.state()
  tab.value = saved.tab
  const merged = emptySlots()
  for (const v of PLM_VERSIONS) {
    merged[v] = { ...emptySlot(), ...saved.versions[v] }
  }
  slots.value = merged
  version.value = saved.version

  service.services.onLog(({ serviceKey, msg, progressive }) =>
    appendLog(serviceKey, msg, progressive),
  )
  service.services.onExit(({ serviceKey }) => {
    running.value = new Set([...running.value].filter((candidate) => candidate !== serviceKey))
  })

  await scan()
  pollStats()
}

/** 系统资源 2s 轮询（CPU 取采样差值，主进程每答一次更新一次基准）。 */
function pollStats(): void {
  const tick = async (): Promise<void> => {
    try {
      stats.value = await service.services.stats()
    } catch {
      // 开发热重载窗口关闭时忽略
    }
  }
  void tick()
  window.setInterval(() => void tick(), 2000)
}
