/** 服务实例运行器 — 启停服务实例（连带子进程树）、日志环形缓冲、事件推送与资源采样。对齐 daix-gui 的 src-tauri/src/procman.rs。 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { cpus, freemem, totalmem, type CpuInfo } from 'node:os'
import { createInterface } from 'node:readline'
import type { Readable } from 'node:stream'
import { IPC } from '@shared/api'
import type { LogLine, Service, ServiceStats } from '@shared/types'
import { BrowserWindow } from 'electron'

const MAX_LOGS = 500

function now(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false })
}

/** 事件只发给主窗口；多窗口场景再考虑广播。 */
function send(channel: string, payload: unknown): void {
  BrowserWindow.getAllWindows()[0]?.webContents.send(channel, payload)
}

/**
 * NVM_HOME 下最高的「完整」v18.x 目录（nvm-windows 布局：%NVM_HOME%\v18.20.8）。
 * 完整安装才可用：残留的 npm.cmd 会指向已删掉的 node_modules/npm，报 npm-prefix.js 缺失。
 */
function node18Dir(): string | null {
  const home = process.env.NVM_HOME
  if (!home) return null
  let names: string[]
  try {
    names = readdirSync(home)
  } catch {
    return null
  }
  const usable = names
    .filter((name) => name.startsWith('v18.'))
    .filter((name) => isCompleteNode(join(home, name)))
    .sort(compareVersions)
  return usable.length > 0 ? join(home, usable[usable.length - 1]) : null
}

function isCompleteNode(dir: string): boolean {
  return (
    existsSync(join(dir, 'node.exe')) && existsSync(join(dir, 'node_modules/npm/bin/npm-cli.js'))
  )
}

/** 目录名里的版本号按数值比（"v18.9" < "v18.10"）。 */
function compareVersions(a: string, b: string): number {
  const ka = a.replace(/^v/, '').split('.')
  const kb = b.replace(/^v/, '').split('.')
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const diff = (Number(ka[i]) || 0) - (Number(kb[i]) || 0)
    if (diff !== 0) return diff
  }
  return 0
}

function killPid(pid: number): void {
  if (pid < 0) return
  if (process.platform === 'win32') {
    // /t = 连带子进程树（与 daix-cli 一致），npm 会派生 node 子进程
    spawn('taskkill', ['/pid', String(pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' })
  } else {
    spawn('kill', ['-9', String(pid)], { stdio: 'ignore' })
  }
}

/**
 * 日志清洗（对齐 CLI sanitizeLogLine）：\r 覆盖式刷新只保留最后非空段；
 * 剥掉 ANSI/OSC 控制序列；空行丢弃。
 */
export function sanitize(raw: string): string | null {
  const base = raw.includes('\r')
    ? (raw
        .split('\r')
        .reverse()
        .find((part) => part.trim() !== '') ?? '')
    : raw
  const line = stripAnsi(base).trimEnd()
  return line === '' ? null : line
}

function stripAnsi(s: string): string {
  let out = ''
  let i = 0
  while (i < s.length) {
    if (s[i] !== '\u001b') {
      out += s[i]
      i += 1
      continue
    }
    const kind = s[i + 1]
    if (kind === '[') {
      // CSI：ESC [ … 终结字母
      i += 2
      while (i < s.length && !/[A-Za-z]/.test(s[i])) i += 1
      i += 1
    } else if (kind === ']') {
      // OSC：ESC ] … BEL 或 ESC \
      i += 2
      while (i < s.length) {
        if (s[i] === '\u0007') {
          i += 1
          break
        }
        if (s[i] === '\u001b' && s[i + 1] === '\\') {
          i += 2
          break
        }
        i += 1
      }
    } else {
      // 其余转义：消费 ESC 与后一个字符
      i += 2
    }
  }
  return out
}

class ServiceRunner {
  private readonly pids = new Map<string, number>()
  private readonly children = new Map<string, ChildProcess>()
  private readonly logs = new Map<string, LogLine[]>()
  /** 已发过退出事件的键：error 与 exit 只发先到的一个，避免渲染层收到双份。 */
  private readonly closedKeys = new Set<string>()

  /** 推一行日志：进环形缓冲并广播给渲染层。 */
  pushLog(key: string, msg: string): void {
    const line: LogLine = { time: now(), msg }
    const list = this.logs.get(key) ?? []
    list.push(line)
    this.logs.set(key, list.length > MAX_LOGS ? list.slice(-MAX_LOGS) : list)
    send(IPC.servicesLog, { serviceKey: key, ...line })
  }

  isRunning(key: string): boolean {
    return this.pids.has(key)
  }

  start(service: Service): void {
    const key = service.serviceKey
    if (this.isRunning(key)) return
    this.closedKeys.delete(key)

    const env: NodeJS.ProcessEnv = { ...process.env, FORCE_COLOR: '0' }
    // v11 固定用 node 18：把 nvm 的 v18 目录前置到本子进程 PATH，不动全局 nvm 选择
    const node18 = service.version === 'v11' ? node18Dir() : null
    if (node18) env.PATH = node18 + ';' + (process.env.PATH ?? '')
    // npm 在 Windows 是 npm.cmd，必须经 cmd /C 执行；windowsHide 防止弹出控制台窗口
    const child = spawn('cmd', ['/C', service.cmd], {
      cwd: service.projectPath,
      env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    this.pids.set(key, child.pid ?? -1)
    this.children.set(key, child)
    this.pushLog(key, '正在启动服务...')
    if (service.version === 'v11') {
      this.pushLog(key, node18 ? 'node 18: ' + node18 : '未找到 NVM_HOME 下的 v18.x，回退全局 node')
    }

    this.watchStream(key, child.stdout)
    this.watchStream(key, child.stderr)
    child.on('error', (error) => {
      // 与基准一致：退出事件无条件发（手动停止后再退出也发）；这里只防 error/exit 双发
      if (this.closedKeys.has(key)) return
      this.closedKeys.add(key)
      this.cleanup(key)
      this.pushLog(key, '启动失败: ' + error.message)
      send(IPC.servicesExit, { serviceKey: key, code: null })
    })
    child.on('exit', (code) => {
      // 与基准 procman.rs 等待线程一致：pid 移除是幂等的，退出日志与事件不再被 stop 拦掉
      if (this.closedKeys.has(key)) return
      this.closedKeys.add(key)
      this.cleanup(key)
      this.pushLog(key, code === 0 ? '进程正常退出' : '进程退出，代码: ' + String(code))
      send(IPC.servicesExit, { serviceKey: key, code })
    })
  }

  stop(key: string): void {
    const pid = this.pids.get(key)
    if (pid === undefined) return
    this.cleanup(key)
    killPid(pid)
    this.pushLog(key, '服务已停止')
  }

  stopAll(): void {
    // 先收集再逐个停：stop 会改 pids，迭代中不能边走边删
    for (const key of Array.from(this.pids.keys())) this.stop(key)
  }

  dump(key: string): LogLine[] {
    return [...(this.logs.get(key) ?? [])]
  }

  private cleanup(key: string): void {
    this.pids.delete(key)
    this.children.delete(key)
  }

  private watchStream(key: string, stream: Readable | null): void {
    if (!stream) return
    const rl = createInterface({ input: stream })
    rl.on('line', (raw) => {
      const msg = sanitize(String(raw))
      if (msg !== null) this.pushLog(key, msg)
    })
  }
}

export const serviceRunner = new ServiceRunner()

// ── 系统资源采样 ────────────────────────────────────────

let lastCpus: CpuInfo[] = cpus()
let lastStats: ServiceStats = { cpu: 0, mem: 0 }

/** CPU 取与上次采样的差值，内存取全局占用；都是 0~100 的百分比。 */
export function sampleStats(): ServiceStats {
  const current = cpus()
  let idleDelta = 0
  let totalDelta = 0
  const n = Math.min(current.length, lastCpus.length)
  for (let i = 0; i < n; i++) {
    const cur = current[i].times
    const prev = lastCpus[i].times
    const sum =
      cur.user -
      prev.user +
      cur.nice -
      prev.nice +
      cur.sys -
      prev.sys +
      cur.irq -
      prev.irq +
      cur.idle -
      prev.idle
    idleDelta += cur.idle - prev.idle
    totalDelta += sum
  }
  lastCpus = current
  const cpu = totalDelta > 0 ? (1 - idleDelta / totalDelta) * 100 : lastStats.cpu
  const mem = (1 - freemem() / totalmem()) * 100
  const clamp = (v: number): number => Math.min(100, Math.max(0, v))
  lastStats = { cpu: clamp(cpu), mem: clamp(mem) }
  return lastStats
}
