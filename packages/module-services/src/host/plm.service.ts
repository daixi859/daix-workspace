/** PLM 服务实例运行器：启停进程树、日志环形缓冲、事件推送与资源采样。 */
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, basename } from 'node:path'
import { cpus, freemem, totalmem, type CpuInfo } from 'node:os'
import type { Readable } from 'node:stream'
import { mergeLog } from '@workbench/contracts/log'
import { PLM_VERSIONS } from '@workbench/contracts/types'
import type {
  OpResult,
  LogLine,
  ListeningPort,
  PlmPaths,
  PlmVersion,
  Service,
  ServiceLogEvent,
  ServiceStats,
  ServicesState,
} from '@workbench/contracts/types'
import {
  loadPaths,
  loadServicesState,
  projectPaths,
  savePaths,
  saveServicesState,
} from './plm-config.ts'
import type { WorkbenchDb } from '@workbench/host/db'
import type { Emit } from '@workbench/host/emit'
import { IpcError, opResult } from '@workbench/host/result'
import * as nginx from './nginx.ts'
import { frontendBuildCmd } from './plm-scripts.ts'
import { killPortHolder, listPorts, portOwners } from './ports.ts'

/** 服务实例运行器 — 启停服务实例（连带子进程树）、日志环形缓冲、事件推送与资源采样。对齐 daix-gui 的 src-tauri/src/procman.rs。 */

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

/** 子进程统一环境：保留 ANSI 颜色，强制终端类型；NO_COLOR 优先级更高，去掉。 */
function baseEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    FORCE_COLOR: '1',
    TERM: 'xterm-256color',
  }
  delete env.NO_COLOR
  return env
}

/** v11 固定用 node 18：把 nvm 的 v18 目录前置到本子进程 PATH，不动全局 nvm 选择；返回所用目录，没找到为 null。 */
function withNode18(env: NodeJS.ProcessEnv, version: PlmVersion): string | null {
  const node18 = version === 'v11' ? node18Dir() : null
  if (node18) env.PATH = node18 + ';' + (process.env.PATH ?? '')
  return node18
}

/**
 * 日志清洗：\r 覆盖式刷新只保留最后非空段；剥掉 OSC 与光标/清屏等控制序列，
 * 但保留 SGR 颜色（ESC [ … m），交给渲染层着色；空行丢弃。
 */
function sanitize(raw: string): string | null {
  const base = raw.includes('\r')
    ? (raw
        .split('\r')
        .reverse()
        .find((part) => visible(part).trim() !== '') ?? '')
    : raw
  const line = stripControls(base).trimEnd()
  return visible(line) === '' ? null : line
}

/** 去掉全部转义序列后的可见文本，用来判断空行。 */
function visible(s: string): string {
  return stripSgr(stripControls(s))
}

/** 扫描转义序列：keepSgr 为 true 时保留 SGR（颜色），否则全部剥掉。 */
function scanEscapes(s: string, keepSgr: boolean): string {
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
      // CSI：ESC [ … 终结字母；只有 SGR（m）是可保留的颜色
      let end = i + 2
      while (end < s.length && !/[A-Za-z]/.test(s[end])) end += 1
      if (keepSgr && s[end] === 'm') out += s.slice(i, end + 1)
      i = end + 1
    } else if (kind === ']') {
      // OSC（标题/超链接）：ESC ] … BEL 或 ESC \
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

/** 只留文本：去掉 SGR 颜色与所有控制序列。 */
function stripSgr(s: string): string {
  return scanEscapes(s, false)
}

/** 保留 SGR 颜色，剥掉其余控制序列。 */
function stripControls(s: string): string {
  return scanEscapes(s, true)
}

class PlmRunner {
  constructor(private readonly emit: Emit) {}

  private readonly pids = new Map<string, number>()
  private readonly children = new Map<string, ChildProcess>()
  private readonly logs = new Map<string, LogLine[]>()
  /** 每条流（stdout / stderr）各自还没遇到 \n 的半行，避免两条流拼成一行。 */
  private readonly pending = new Map<string, string>()
  /** 已发过退出事件的键：error 与 exit 只发先到的一个，避免渲染层收到双份。 */
  private readonly closedKeys = new Set<string>()

  /**
   * 推一行日志：进环形缓冲并广播给渲染层。progressive 表示覆盖式刷新（进度条），
   * 原地替换最近一条进度行——stdout 与 stderr 交错时也能收在同一行里。
   */
  pushLog(key: string, msg: string, progressive = false): void {
    const list = this.logs.get(key) ?? []
    mergeLog(list, { msg, progressive }, progressive)
    this.logs.set(key, list)
    const event: ServiceLogEvent = { serviceKey: key, msg, progressive }
    this.emit('log', event)
  }

  isRunning(key: string): boolean {
    return this.pids.has(key)
  }

  start(service: Service): void {
    const key = service.serviceKey
    if (this.isRunning(key)) return
    this.closedKeys.delete(key)
    // 上一次运行留下的进度行不再可覆盖，否则新进度条会插到旧位置
    for (const line of this.logs.get(key) ?? []) line.progressive = false

    const env = baseEnv()
    const node18 = withNode18(env, service.version)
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

    this.watchStream(key, child.stdout, 'out')
    this.watchStream(key, child.stderr, 'err')
    child.on('error', (error) => {
      // 与基准一致：退出事件无条件发（手动停止后再退出也发）；这里只防 error/exit 双发
      if (this.closedKeys.has(key)) return
      this.closedKeys.add(key)
      this.cleanup(key)
      this.pushLog(key, '启动失败: ' + error.message)
      this.emit('exit', { serviceKey: key, code: null })
    })
    child.on('exit', (code) => {
      // 与基准 procman.rs 等待线程一致：pid 移除是幂等的，退出日志与事件不再被 stop 拦掉
      if (this.closedKeys.has(key)) return
      this.closedKeys.add(key)
      this.cleanup(key)
      this.pushLog(key, code === 0 ? '进程正常退出' : '进程退出，代码: ' + String(code))
      this.emit('exit', { serviceKey: key, code })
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

  /** 一次性任务（Maven 编译、前端 build）：日志写到同一服务键，不进入运行态；v11 同样用 node 18。 */
  runOnce(key: string, cmd: string, cwd: string, version: PlmVersion): Promise<number | null> {
    const env = baseEnv()
    withNode18(env, version)
    return new Promise((resolve) => {
      const child = spawn('cmd', ['/C', cmd], {
        cwd,
        env,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      this.watchStream(key, child.stdout, 'out')
      this.watchStream(key, child.stderr, 'err')
      let settled = false
      const finish = (code: number | null): void => {
        if (settled) return
        settled = true
        resolve(code)
      }
      child.on('error', (error) => {
        this.pushLog(key, '编译启动失败: ' + error.message)
        finish(null)
      })
      // close 比 exit 晚：保证 stdio 已排空，日志不会漏在“编译成功”之后
      child.on('close', (code) => finish(code))
    })
  }

  dump(key: string): LogLine[] {
    return [...(this.logs.get(key) ?? [])]
  }

  private cleanup(key: string): void {
    this.pids.delete(key)
    this.children.delete(key)
  }

  private watchStream(key: string, stream: Readable | null, tag: 'out' | 'err'): void {
    if (!stream) return
    // 不能再用 readline：进度条只发 \r 不发 \n，等换行会把过程吞掉
    // pending 按流分开：stdout 与 stderr 的半行不能拼到一起
    const slot = key + '\u0000' + tag
    stream.on('data', (chunk: Buffer | string) => this.consume(key, slot, String(chunk)))
    stream.on('close', () => this.flushPending(key, slot))
  }

  /** 原始块按 \n 切行；行尾的 \r 是 CRLF，剥掉后再判断段内是否还有 \r。 */
  private consume(key: string, slot: string, chunk: string): void {
    const parts = ((this.pending.get(slot) ?? '') + chunk).split('\n')
    this.pending.set(slot, parts.pop() ?? '')
    for (const part of parts) this.pushLine(key, part)
    const rest = this.pending.get(slot) ?? ''
    // 只有「不是行尾」的 \r 才值得立刻刷出来；行尾 \r 等下一块的 \n
    if (rest.slice(0, -1).includes('\r')) this.pushLine(key, rest)
  }

  /** 流结束时把最后半行补上；只有含 \r 的进度条才参与覆盖。 */
  private flushPending(key: string, slot: string): void {
    const rest = this.pending.get(slot)
    this.pending.delete(slot)
    if (rest) this.pushLine(key, rest)
  }

  /** 去掉 CRLF 的行尾 \r，剩下的 \r 才是进度条覆盖。 */
  private pushLine(key: string, raw: string): void {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw
    this.pushRaw(key, line, line.includes('\r'))
  }

  private pushRaw(key: string, raw: string, progressive: boolean): void {
    const msg = sanitize(raw)
    if (msg !== null) this.pushLog(key, msg, progressive)
  }
}

// ── 系统资源采样 ────────────────────────────────────────

let lastCpus: CpuInfo[] = cpus()
let lastStats: ServiceStats = { cpu: 0, mem: 0 }

/** CPU 取与上次采样的差值，内存取全局占用；都是 0~100 的百分比。 */
function sampleStats(): ServiceStats {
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

/** 服务扫描 — 规则逐条对齐 daix-gui 的 src-tauri/src/services.rs（源头是 daix-cli）。 */

/**
 * v20 后端服务：仓库目录名、服务名、默认端口与 Maven 启动模块（相对仓库根），按启动顺序排列。
 * 端口以启动模块本地 config/application-3rd.properties 为准，没有覆盖时用这里的默认端口。
 */
const BACKEND_SERVICES = [
  {
    repo: 'inteplm-common-v20',
    name: 'common',
    port: '8081',
    module: 'inteplm_common_service/inteplm_common_start',
  },
  {
    repo: 'inteplm-basic-v20',
    name: 'basic',
    port: '8082',
    module: 'inteplm_basic_service/inteplm_basic_start',
  },
  {
    repo: 'inteplm-pdm-v20',
    name: 'pdm',
    port: '8083',
    module: 'inteplm_pdm_service/inteplm_pdm_start',
  },
  {
    repo: 'IntePLM-FlowEngineMain',
    name: 'flowengine',
    port: '8095',
    module: 'inteplm_flowengine_service/inteplm_flowengine_start',
  },
  {
    repo: 'inteplm-application-v20',
    name: 'application',
    port: '8099',
    module: 'inteplm_application_service/inteplm_application_start',
  },
] as const

/** 后端 Maven：优先 MAVEN_HOME / M2_HOME，找不到时交给 PATH 上的 mvn。 */
function mavenExecutable(): string {
  for (const home of [process.env.MAVEN_HOME, process.env.M2_HOME]) {
    if (!home) continue
    const exe = join(home, 'bin', 'mvn.cmd')
    if (existsSync(exe)) return exe
  }
  return 'mvn'
}

/** cmd /C 里带空格的路径要加引号（Maven 装在 Program Files 时）。 */
function quotePath(path: string): string {
  return path.includes(' ') ? '"' + path + '"' : path
}

/** 后端端口以启动模块本地覆盖配置为准，没有覆盖时读打包配置，最后回退清单默认值。 */
function backendPort(startDir: string, fallback: string): string {
  const files = [
    join(startDir, 'config', 'application-3rd.properties'),
    join(startDir, 'src', 'main', 'resources', 'config', 'application.properties'),
    join(startDir, 'src', 'main', 'resources', 'application.properties'),
  ]
  for (const file of files) {
    if (!existsSync(file)) continue
    try {
      const match = readFileSync(file, 'utf8').match(/^\s*server\.port\s*=\s*(\d+)/m)
      if (match) return match[1]
    } catch {
      // 单个配置文件读不了就试下一个，不为它中断整次扫描
    }
  }
  return fallback
}

/** 扫描一个后端根目录：只认清单里存在启动模块 pom 的仓库。 */
function scanBackend(root: string): Service[] {
  const out: Service[] = []
  const mvn = quotePath(mavenExecutable())
  for (const spec of BACKEND_SERVICES) {
    const repoDir = join(root, spec.repo)
    const startDir = join(repoDir, spec.module)
    if (!existsSync(join(startDir, 'pom.xml'))) continue
    const projectPath = startDir.replace(/\\/g, '/')
    // 有仓库根 pom 就整仓编译：只编启动模块会漏掉兄弟模块的改动，命令却照样成功
    const compileRoot = existsSync(join(repoDir, 'pom.xml')) ? repoDir : startDir
    out.push({
      version: 'v20-backend',
      name: spec.name,
      key: 'backend:' + spec.name,
      cmd: mvn + ' -nsu -Ppostgres spring-boot:run',
      compileCmd: mvn + ' -f ' + quotePath(compileRoot) + ' -nsu -Ppostgres -DskipTests compile',
      port: backendPort(startDir, spec.port),
      project: 'v20 后端',
      projectPath,
      serviceKey: projectPath + ':backend:' + spec.name,
      selected: false,
      isDuplicate: false,
    })
  }
  return out
}

/** 提取 "--port=8081" 之类的旗标值。 */
function extractFlag(cmd: string, flag: string): string | null {
  const i = cmd.indexOf(flag)
  if (i < 0) return null
  const rest = cmd.slice(i + flag.length)
  const end = rest.indexOf(' ')
  return end < 0 ? rest : rest.slice(0, end)
}

function scanProject(dir: string, version: PlmVersion): Service[] {
  let pkg: unknown
  try {
    pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  } catch {
    return []
  }
  const scripts = (pkg as { scripts?: Record<string, unknown> } | null)?.scripts
  if (!scripts || typeof scripts !== 'object') return []

  const byName = new Map<string, Service>()
  for (const [key, value] of Object.entries(scripts)) {
    if (typeof value !== 'string') continue
    const isServeScript =
      key.startsWith('serve:') ||
      (key === 'serve' && value.includes('--name=')) ||
      key === 'serve-rpm'
    if (!isServeScript) continue

    const port = extractFlag(value, '--port=') ?? (key === 'serve-rpm' ? '8088' : '')
    const name = key.startsWith('serve:')
      ? key.slice('serve:'.length)
      : (extractFlag(value, '--name=') ?? key)
    const project = basename(dir)
    const projectPath = dir.replace(/\\/g, '/')
    const serviceKey = key.startsWith('serve:')
      ? projectPath + ':' + key
      : projectPath + ':' + key + ':' + name

    const svc: Service = {
      version,
      name,
      key,
      cmd: 'npm run ' + key,
      compileCmd: frontendBuildCmd(scripts, name),
      port,
      project,
      projectPath,
      serviceKey,
      selected: false,
      isDuplicate: false,
    }
    // 同项目内同名去重：保留 serve: 约定脚本（对齐 CLI）
    const kept = byName.get(name)
    if (kept && kept.key.startsWith('serve:')) continue
    byName.set(name, svc)
  }
  return [...byName.values()]
}

function markDuplicates(services: Service[]): void {
  const count = new Map<string, number>()
  for (const svc of services) count.set(svc.name, (count.get(svc.name) ?? 0) + 1)
  for (const svc of services) svc.isDuplicate = (count.get(svc.name) ?? 0) > 1
}

/** 按项目分组，组内按名称排序。 */
function sortServices(services: Service[]): void {
  services.sort((a, b) => {
    const pa = (a.project ?? '').toLowerCase()
    const pb = (b.project ?? '').toLowerCase()
    return pa.localeCompare(pb) || a.name.localeCompare(b.name)
  })
}

function scanServices(db: WorkbenchDb, version: PlmVersion): Service[] {
  const all: Service[] = []
  if (version === 'v20-backend') {
    for (const dir of projectPaths(db, version)) all.push(...scanBackend(dir))
    markDuplicates(all)
    return all
  }
  for (const dir of projectPaths(db, version)) {
    all.push(...scanProject(dir, version))
  }
  markDuplicates(all)
  sortServices(all)
  return all
}

/** PLM 服务管理：扫描项目里的服务实例、启停进程、日志与资源采样。 */
export class PlmService {
  readonly #runner: PlmRunner
  readonly #compiling = new Set<string>()

  constructor(
    emit: Emit,
    private readonly db: WorkbenchDb,
  ) {
    this.#runner = new PlmRunner(emit)
  }

  /** 按版本扫描 PLM 项目里的服务。 */
  scan(version: PlmVersion): Service[] {
    return scanServices(this.db, version)
  }

  /** 启动一个服务；spawn 失败走结果信封。 */
  start(service: Service): Promise<OpResult<null>> {
    return opResult(async () => {
      if (this.#compiling.has(service.serviceKey)) throw new IpcError('正在编译，请稍候')
      this.#runner.start(service)
      return null
    })
  }

  /** 编译服务（后端 Maven、前端 npm build）：日志走同一服务键，编译期间不进入运行态。 */
  compile(service: Service): Promise<OpResult<null>> {
    return opResult(async () => {
      const key = service.serviceKey
      if (!service.compileCmd) throw new IpcError('该服务不支持编译')
      if (this.#runner.isRunning(key)) throw new IpcError('服务运行中，请先停止再编译')
      if (this.#compiling.has(key)) throw new IpcError('正在编译，请稍候')
      this.#compiling.add(key)
      try {
        this.#runner.pushLog(key, '正在编译: ' + service.compileCmd)
        const code = await this.#runner.runOnce(
          key,
          service.compileCmd,
          service.projectPath,
          service.version,
        )
        if (code !== 0) {
          const message = code === null ? '编译启动失败' : '编译失败，退出码: ' + String(code)
          // 启动失败时 runOnce 已把底层错误写进日志；非零退出码在这里补一行
          if (code !== null) this.#runner.pushLog(key, message)
          throw new IpcError(message)
        }
        this.#runner.pushLog(key, '编译成功')
        return null
      } finally {
        this.#compiling.delete(key)
      }
    })
  }

  /** 本地 nginx 是否在运行（9000 端口后端映射）。 */
  nginxRunning(): boolean {
    return nginx.isRunning()
  }

  /** 启动本地 nginx；后台常驻，不随窗口关闭退出。 */
  startNginx(): Promise<OpResult<null>> {
    return opResult(async () => {
      await nginx.start()
      return null
    })
  }

  /** 停止本地 nginx。 */
  stopNginx(): Promise<OpResult<null>> {
    return opResult(async () => {
      await nginx.stop()
      return null
    })
  }

  stop(serviceKey: string): void {
    this.#runner.stop(serviceKey)
  }

  stopAll(): void {
    this.#runner.stopAll()
  }

  /** 取某个服务的日志（主进程环形缓冲）。 */
  logs(serviceKey: string): LogLine[] {
    return this.#runner.dump(serviceKey)
  }

  /** 系统资源占用（CPU / 内存百分比）。 */
  stats(): ServiceStats {
    return sampleStats()
  }

  /** 三个版本的服务端口里正在监听的那些。 */
  ports(): Promise<ListeningPort[]> {
    const services = PLM_VERSIONS.flatMap((version) => scanServices(this.db, version))
    return listPorts(portOwners(services))
  }

  /** 结束占用端口的进程（避免端口被占）。 */
  killProcess(pid: number): Promise<OpResult<null>> {
    return opResult(async () => {
      await killPortHolder(pid)
      return null
    })
  }

  /** PLM 项目路径配置。 */
  paths(): PlmPaths {
    return loadPaths(this.db)
  }

  setPaths(input: PlmPaths): PlmPaths {
    return savePaths(this.db, input)
  }

  /** 模块界面状态：版本、页签、各版本槽位。 */
  state(): ServicesState {
    return loadServicesState(this.db)
  }

  saveState(state: ServicesState): void {
    saveServicesState(this.db, state)
  }

  /** 订阅：主进程不执行，预加载把它接到 services:event:log。 */
  onLog(_listener: (event: ServiceLogEvent) => void): () => void {
    throw new Error('订阅在预加载侧实现')
  }

  /** 订阅：主进程不执行，预加载把它接到 services:event:exit。 */
  onExit(_listener: (event: { serviceKey: string; code: number | null }) => void): () => void {
    throw new Error('订阅在预加载侧实现')
  }
}
