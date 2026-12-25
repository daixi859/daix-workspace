/** PDF 预览：默认下载链接先由主进程取回临时文件，再交给独立窗口里的内置阅读器。 */
import { BrowserWindow, app, net, shell } from 'electron'
import { randomUUID } from 'node:crypto'
import { createWriteStream, existsSync, rmSync } from 'node:fs'
import { mkdir, open, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'
import type { PdfPreviewInput } from '@workbench/contracts/types'
import { IpcError } from '@workbench/host/result'
import { resourcePath } from './paths'

const PREVIEW_DIR = 'daix-workspace-pdf'
/** 整次下载的时限；到点还没下完就放弃。 */
const DOWNLOAD_TIMEOUT_MS = 30_000
const PDF_HEADER = '%PDF-'

/** 按 URL 复用预览窗口：同一份 PDF 重复点击只聚焦已有窗口。 */
const windows = new Map<string, BrowserWindow>()
/** 同一 URL 正在下载时复用同一个任务，按钮的加载态随任务结束。 */
const jobs = new Map<string, Promise<void>>()
let prepared: Promise<void> | null = null

/** 下载时可带的额外请求头（如社区 Cookie）；由调用方按可信域决定是否给出。 */
export interface PdfPreviewOptions {
  headers?: Record<string, string>
}

function previewDir(): string {
  return join(app.getPath('temp'), PREVIEW_DIR)
}

/** 临时目录每次启动只用一轮：首次预览前清掉上次的残留，再建空目录。 */
function prepareDir(): Promise<void> {
  if (!prepared) {
    prepared = (async () => {
      // 上次遗留的文件可能仍被系统阅读器占用：清不掉就留着，别挡本次预览
      await rm(previewDir(), { recursive: true, force: true }).catch(() => {})
      await mkdir(previewDir(), { recursive: true })
    })()
  }
  return prepared
}

/** 阅读器工具栏会显示文件名：用原附件名（清掉路径与 Windows 非法字符），目录名仍是随机 UUID。 */
function pdfFileName(name: string): string {
  const forbidden = new Set('\\/:*?"<>|')
  let base = [...name]
    .filter((char) => char.charCodeAt(0) >= 32 && !forbidden.has(char))
    .join('')
    .replace(/\.pdf$/i, '')
    .trim()
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(base)) base = '_' + base
  base = base.replace(/[. ]+$/g, '').slice(0, 100)
  return (base || 'preview') + '.pdf'
}

/** 默认下载链接：按流写进临时文件；整次下载超过时限就中止。 */
async function download(
  url: string,
  target: string,
  headers?: Record<string, string>,
): Promise<void> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS)
  try {
    const response = await net.fetch(url, { signal: controller.signal, headers })
    if (!response.ok) throw new IpcError('下载失败：HTTP ' + response.status)
    if (!response.body) throw new IpcError('下载链接没有返回内容')
    // net.fetch 的 body 与 node:stream/web 的 ReadableStream 类型版本不同，形状一致
    const body = Readable.fromWeb(
      response.body as unknown as Parameters<typeof Readable.fromWeb>[0],
    )
    await pipeline(body, createWriteStream(target))
  } catch (error) {
    if (error instanceof IpcError) throw error
    if (controller.signal.aborted) throw new IpcError('下载超时，请稍后重试')
    throw new IpcError('下载失败：' + (error instanceof Error ? error.message : String(error)))
  } finally {
    clearTimeout(timer)
  }
}

/** 下载链接返回的可能是登录页或错误 JSON；前 1 KB 里有 PDF 文件头才算数。 */
async function isPdfFile(file: string): Promise<boolean> {
  const handle = await open(file, 'r')
  try {
    const head = Buffer.alloc(1024)
    const { bytesRead } = await handle.read(head, 0, head.length, 0)
    return head.subarray(0, bytesRead).indexOf(PDF_HEADER) !== -1
  } finally {
    await handle.close()
  }
}

/** 把已有预览窗口叫到前台：从最小化恢复、显示并聚焦。 */
function revealPreview(win: BrowserWindow): void {
  if (win.isDestroyed()) return
  if (win.isMinimized()) win.restore()
  if (!win.isVisible()) win.show()
  win.focus()
}

function createPreviewWindow(name: string, file: string): BrowserWindow {
  const iconPath = resourcePath('icon.ico')
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    minWidth: 640,
    minHeight: 480,
    show: false,
    title: name,
    autoHideMenuBar: true,
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Chromium 内置的 PDF 阅读器是一个扩展，需要放行 plugins
      plugins: true,
      spellcheck: false,
    },
  })
  // 阅读器会用自己的页面标题覆盖窗口标题，保留附件名
  win.on('page-title-updated', (event) => event.preventDefault())
  // 只给内置阅读器看文件：新窗口一律拒绝，跳转只放行自己的临时文件
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  const local = pathToFileURL(file).href
  win.webContents.on('will-navigate', (event, target) => {
    if (target !== local) event.preventDefault()
  })
  return win
}

/** 下载并打开（或聚焦）一份 PDF 的独立预览窗口。 */
export async function openPdfPreview(
  input: PdfPreviewInput,
  options: PdfPreviewOptions = {},
): Promise<void> {
  const url = typeof input?.url === 'string' ? input.url.trim() : ''
  const name = typeof input?.name === 'string' && input.name.trim() ? input.name.trim() : 'PDF 预览'

  const opened = windows.get(url)
  if (opened && !opened.isDestroyed()) {
    revealPreview(opened)
    return
  }
  if (!/^https:\/\//i.test(url)) throw new IpcError('只支持 https 的 PDF 下载链接')

  const running = jobs.get(url)
  if (running) {
    await running
    const win = windows.get(url)
    if (win) revealPreview(win)
    return
  }

  const job = (async () => {
    await prepareDir()
    const dir = join(previewDir(), randomUUID())
    await mkdir(dir, { recursive: true })
    const file = join(dir, pdfFileName(name))
    try {
      await download(url, file, options.headers)
      if (!(await isPdfFile(file))) throw new IpcError('这个链接返回的不是 PDF 文件')
    } catch (error) {
      // 清理是善后动作：失败也不能顶替真正的下载错误
      await rm(dir, { recursive: true, force: true }).catch(() => {})
      throw error
    }

    let win: BrowserWindow
    try {
      win = createPreviewWindow(name, file)
    } catch (error) {
      await rm(dir, { recursive: true, force: true }).catch(() => {})
      throw error
    }
    // 交给系统阅读器兜底时文件不能马上删：保持到下次启动由 prepareDir 清理
    let keepFile = false
    win.on('closed', () => {
      if (windows.get(url) === win) windows.delete(url)
      if (!keepFile) void rm(dir, { recursive: true, force: true }).catch(() => {})
    })
    windows.set(url, win)
    try {
      await win.loadFile(file)
      revealPreview(win)
    } catch {
      // 内置阅读器没起来：交给系统默认阅读器
      keepFile = true
      windows.delete(url)
      if (!win.isDestroyed()) win.destroy()
      const failure = await shell.openPath(file)
      if (failure) {
        keepFile = false
        await rm(dir, { recursive: true, force: true }).catch(() => {})
        throw new IpcError('无法预览这个 PDF：' + failure)
      }
    }
  })()
  jobs.set(url, job)
  try {
    await job
  } finally {
    if (jobs.get(url) === job) jobs.delete(url)
  }
}

/** 退出前清空预览临时文件；仍被阅读器占用的文件留到下次启动 prepareDir 清理。 */
export function cleanupPdfPreviews(): void {
  try {
    rmSync(previewDir(), { recursive: true, force: true })
  } catch {
    // 留给 prepareDir 在下次启动时清理
  }
}
