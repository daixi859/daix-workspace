/** 本地 nginx：v20 后端的 9000 端口映射；状态以 pid 文件为准，启停走命令行。 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IpcError } from '@workbench/host/result'

/** nginx 安装目录；默认是本机常用路径，换机器时用 NGINX_HOME 指过去。 */
const NGINX_DIR = (process.env.NGINX_HOME ?? 'D:\\nginx-1.9.6').replace(/[\\/]+$/, '')
const NGINX_EXE = join(NGINX_DIR, 'nginx.exe')
/** -p 前缀要正斜杠并带结尾斜杠：日志与 pid 都落在它下面。 */
const NGINX_PREFIX = NGINX_DIR.replace(/\\/g, '/') + '/'
const NGINX_PID_FILE = join(NGINX_DIR, 'logs', 'nginx.pid')

/** pid 文件里的进程还活着才算运行中。 */
function runningPid(): number | null {
  try {
    const pid = Number(readFileSync(NGINX_PID_FILE, 'utf8').trim())
    if (!Number.isInteger(pid) || pid <= 0) return null
    process.kill(pid, 0)
    return pid
  } catch {
    return null
  }
}

/** 轮询等 nginx 进入目标状态；启动与停止共用。 */
async function waitFor(alive: boolean): Promise<boolean> {
  for (let i = 0; i < 30; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100))
    if ((runningPid() !== null) === alive) return true
  }
  return false
}

export function isRunning(): boolean {
  return runningPid() !== null
}

/** 启动 nginx：先 -t 校验配置，再后台拉起；等 pid 文件出现才返回。 */
export async function start(): Promise<void> {
  if (runningPid() !== null) return
  if (!existsSync(NGINX_EXE))
    throw new IpcError('未找到 nginx: ' + NGINX_EXE + '（可用 NGINX_HOME 指定目录）')
  const check = spawnSync(NGINX_EXE, ['-t', '-p', NGINX_PREFIX], {
    cwd: NGINX_DIR,
    windowsHide: true,
    encoding: 'utf8',
  })
  if (check.status !== 0) {
    const detail = (check.stderr || check.stdout || check.error?.message || '').trim()
    throw new IpcError('nginx 配置校验失败' + (detail ? ': ' + detail : ''))
  }
  const child = spawn(NGINX_EXE, ['-p', NGINX_PREFIX], {
    cwd: NGINX_DIR,
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  // spawn 的 error 不接会崩主进程；真正的失败由下面的 pid 轮询兜底
  child.on('error', () => {})
  child.unref()
  if (!(await waitFor(true))) throw new IpcError('nginx 启动超时')
}

/** 停止 nginx；等 pid 文件消失才返回。 */
export async function stop(): Promise<void> {
  if (runningPid() === null) return
  const result = spawnSync(NGINX_EXE, ['-p', NGINX_PREFIX, '-s', 'stop'], {
    cwd: NGINX_DIR,
    windowsHide: true,
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || result.error?.message || '').trim()
    throw new IpcError('nginx 停止失败' + (detail ? ': ' + detail : ''))
  }
  if (!(await waitFor(false))) throw new IpcError('nginx 停止超时')
}
