/** 本机监听端口：netstat / tasklist 是 Windows 的命令行工具，解析抽成纯函数便于测试。 */
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { ListeningPort, PlmVersion, Service } from '@workbench/contracts/types'
import { IpcError } from '@workbench/host/result'

const run = promisify(execFile) as (
  file: string,
  args: string[],
  options: { windowsHide: boolean; maxBuffer: number },
) => Promise<{ stdout: string; stderr: string }>

const MAX_BUFFER = 8 * 1024 * 1024

/** netstat 里的一条监听：端口与占用进程。 */
export interface TcpListener {
  port: number
  pid: number
}

/**
 * 解析 netstat -ano，只留 LISTENING 的 TCP 行（状态列不随系统语言本地化）。
 * 同一进程在 0.0.0.0 与 [::] 上双栈监听会出两行，按端口 + pid 去重。
 */
export function parseNetstat(stdout: string): TcpListener[] {
  const found = new Map<string, TcpListener>()
  for (const line of stdout.split(/\r?\n/)) {
    // 「TCP    0.0.0.0:8080    0.0.0.0:0    LISTENING    1234」
    const match = /^\s*TCP\s+\S+:(\d+)\s+\S+\s+LISTENING\s+(\d+)\s*$/i.exec(line)
    if (!match) continue
    const port = Number(match[1])
    const pid = Number(match[2])
    if (port === 0) continue
    const key = port + ':' + pid
    if (!found.has(key)) found.set(key, { port, pid })
  }
  return [...found.values()]
}

/** 解析 tasklist /fo csv /nh：PID → 进程名。 */
export function parseTasklist(stdout: string): Map<number, string> {
  const names = new Map<number, string>()
  for (const line of stdout.split(/\r?\n/)) {
    const match = /^"([^"]*)","(\d+)"/.exec(line.trim())
    if (match) names.set(Number(match[2]), match[1])
  }
  return names
}

/** 版本在端口页签里的显示名。 */
const VERSION_LABELS: Record<PlmVersion, string> = {
  v20: 'v20',
  v11: 'v11',
  'v20-backend': 'v20 后端',
}

/**
 * 服务声明的端口 → 归属描述（版本 · 项目 · 服务名）。
 * 端口页签只列这些端口：其余监听端口不归三个版本的服务管，列出来只会干扰。
 */
export function portOwners(services: Service[]): Map<number, string> {
  const owners = new Map<number, string>()
  for (const svc of services) {
    const port = Number(svc.port)
    if (!Number.isInteger(port) || port <= 0) continue
    const label = VERSION_LABELS[svc.version] + ' · ' + (svc.project ?? '') + ' · ' + svc.name
    const prev = owners.get(port)
    owners.set(port, prev ? prev + '、' + label : label)
  }
  return owners
}

/** 工作台自己的主进程与父进程：关掉它们等于关掉工作台。 */
function protectedPids(): Set<number> {
  const pids = new Set<number>([process.pid])
  if (process.ppid > 0) pids.add(process.ppid)
  return pids
}

/** 服务端口里正在监听的那些，按端口升序；owners 之外的端口不列。 */
export async function listPorts(owners: Map<number, string>): Promise<ListeningPort[]> {
  // shortcut: 只实现 Windows（netstat / tasklist）；macOS、Linux 要改用 lsof -nP -iTCP -sTCP:LISTEN
  if (process.platform !== 'win32') return []
  const [netstat, tasklist] = await Promise.all([
    run('netstat', ['-ano'], { windowsHide: true, maxBuffer: MAX_BUFFER }),
    run('tasklist', ['/fo', 'csv', '/nh'], { windowsHide: true, maxBuffer: MAX_BUFFER }),
  ])
  const names = parseTasklist(tasklist.stdout)
  const self = protectedPids()
  return parseNetstat(netstat.stdout)
    .filter(({ port }) => owners.has(port))
    .sort((a, b) => a.port - b.port)
    .map(({ port, pid }) => ({
      port,
      pid,
      process: names.get(pid) ?? '',
      self: self.has(pid),
      owner: owners.get(port) ?? '',
    }))
}

/** 结束占用端口的进程，连带子进程树；系统进程与工作台自己的进程拒绝。 */
export async function killPortHolder(pid: number): Promise<void> {
  if (!Number.isInteger(pid) || pid <= 0) throw new IpcError('无效的进程号')
  if (pid === 4) throw new IpcError('系统进程不能关闭')
  if (protectedPids().has(pid)) throw new IpcError('不能关闭工作台自己的进程')
  try {
    await run('taskkill', ['/pid', String(pid), '/t', '/f'], {
      windowsHide: true,
      maxBuffer: MAX_BUFFER,
    })
  } catch (error) {
    const detail = (error as { stderr?: string }).stderr?.trim()
    throw new IpcError('关闭进程失败' + (detail ? '：' + detail : ''))
  }
}
