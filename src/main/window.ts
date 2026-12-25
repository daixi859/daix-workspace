import { BrowserWindow, nativeTheme, screen, shell } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { THEME_BACKGROUND, type Appearance } from '@workbench/contracts/appearance'
import { eventChannel } from '@workbench/contracts/ipc'
import type { WorkbenchDb } from '@workbench/host/db'
import { resourcePath } from './paths'
import type { Settings } from './settings'

const WINDOW_KEY = 'window'
const SAVE_DEBOUNCE = 500

/** 主窗口；托盘、第二实例与 macOS activate 找的是它，不是任意窗口。 */
let mainWin: BrowserWindow | null = null

export function getMainWindow(): BrowserWindow | null {
  return mainWin !== null && !mainWin.isDestroyed() ? mainWin : null
}

/** 托盘「退出」会先打这个标记；只有打过标记，close 事件才真的销毁窗口。 */
let quitting = false

export function markQuitting(): void {
  quitting = true
}

/**
 * 上次会话的窗口几何：还原尺寸加是否最大化。
 * 最大化时 getBounds() 返回的是最大化尺寸，所以还原尺寸只在非最大化时记录。
 */
interface WindowState {
  width: number
  height: number
  x?: number
  y?: number
  isMaximized: boolean
}

function loadWindowState(db: WorkbenchDb): WindowState | null {
  const raw = db.kvGet(WINDOW_KEY)
  if (raw === null) return null
  try {
    const state = JSON.parse(raw) as Partial<WindowState>
    if (typeof state.width !== 'number' || typeof state.height !== 'number') return null
    return {
      width: state.width,
      height: state.height,
      x: typeof state.x === 'number' ? state.x : undefined,
      y: typeof state.y === 'number' ? state.y : undefined,
      isMaximized: state.isMaximized === true,
    }
  } catch {
    return null
  }
}

/**
 * 显示器变了（拔掉、改分辨率）就只还原尺寸，x/y 交给系统居中。
 * 「落在可见范围」按可见面积计：至少三成在任一显示器的 workArea 内，否则视为不可见。
 */
const MIN_VISIBLE_RATIO = 0.3

function isOnScreen(state: WindowState): boolean {
  const { x, y, width, height } = state
  if (x === undefined || y === undefined) return false
  return screen.getAllDisplays().some((display) => {
    const area = display.workArea
    const overlapX = Math.min(x + width, area.x + area.width) - Math.max(x, area.x)
    const overlapY = Math.min(y + height, area.y + area.height) - Math.max(y, area.y)
    if (overlapX <= 0 || overlapY <= 0) return false
    return (overlapX * overlapY) / (width * height) >= MIN_VISIBLE_RATIO
  })
}

/** 最大化状态切换：保留已存的还原尺寸，只更新标记。 */
function saveMaximizedFlag(db: WorkbenchDb): void {
  const saved = loadWindowState(db)
  if (saved) db.kvSet(WINDOW_KEY, JSON.stringify({ ...saved, isMaximized: true }))
}

function bindWindowState(win: BrowserWindow, db: WorkbenchDb): void {
  let timer: NodeJS.Timeout | null = null

  const save = (): void => {
    // 调度与执行之间状态可能已变（如防抖窗口内双击最大化）：此时不写几何，
    // 交给 maximize 事件只更新标记，避免最大化尺寸污染还原尺寸。
    if (win.isMaximized() || win.isMinimized()) return
    const bounds = win.getBounds()
    const state: WindowState = {
      width: bounds.width,
      height: bounds.height,
      x: bounds.x,
      y: bounds.y,
      isMaximized: win.isMaximized(),
    }
    db.kvSet(WINDOW_KEY, JSON.stringify(state))
  }

  // 最大化与最小化都不改还原尺寸，跳过；unmaximize 后 bounds 已回到还原尺寸，直接存。
  const schedule = (): void => {
    if (win.isMaximized() || win.isMinimized()) return
    if (timer !== null) clearTimeout(timer)
    timer = setTimeout(save, SAVE_DEBOUNCE)
  }
  win.on('resize', schedule)
  win.on('move', schedule)
  win.on('maximize', () => saveMaximizedFlag(db))
  win.on('unmaximize', save)

  // 防抖窗口期内退出会丢最后一次变更，关闭时同步补写一次。
  win.on('close', () => {
    if (timer !== null) clearTimeout(timer)
    if (win.isMaximized()) saveMaximizedFlag(db)
    else if (!win.isMinimized()) save()
  })
}

function isDark(theme: Appearance['theme']): boolean {
  return theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors)
}

/** 把外观同步给系统 UI:原生菜单、DevTools、窗口底色都跟着变。 */
export function applyAppearance(appearance: Appearance): void {
  nativeTheme.themeSource = appearance.theme
  const background = isDark(appearance.theme) ? THEME_BACKGROUND.dark : THEME_BACKGROUND.light
  for (const win of BrowserWindow.getAllWindows()) win.setBackgroundColor(background)
}

export function createMainWindow(db: WorkbenchDb, settings: Settings): BrowserWindow {
  const { appearance } = settings.initial()
  nativeTheme.themeSource = appearance.theme

  const saved = loadWindowState(db)
  const restorePosition = saved !== null && isOnScreen(saved)
  // 任务栏图标：随仓库放在 resources/；缺失时回落到可执行文件的默认图标。
  const iconPath = resourcePath('icon.ico')
  const win = new BrowserWindow({
    width: saved?.width ?? 1440,
    height: saved?.height ?? 900,
    ...(restorePosition ? { x: saved?.x, y: saved?.y } : {}),
    minWidth: 1120,
    minHeight: 720,
    show: false,
    title: 'Workspace',
    ...(existsSync(iconPath) ? { icon: iconPath } : {}),
    autoHideMenuBar: true,
    backgroundColor: isDark(appearance.theme) ? THEME_BACKGROUND.dark : THEME_BACKGROUND.light,
    // Windows / Linux：彻底无边框，窗口控件自绘；macOS：隐藏标题栏但保留红绿灯。
    ...(process.platform === 'darwin'
      ? { titleBarStyle: 'hidden' as const, trafficLightPosition: { x: 14, y: 11 } }
      : { frame: false }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  })
  mainWin = win
  win.on('closed', () => {
    if (mainWin === win) mainWin = null
  })

  win.once('ready-to-show', () => {
    win.show()
    if (saved?.isMaximized) win.maximize()
  })

  bindWindowState(win, db)

  // 关闭按钮只把窗口收进托盘：真正退出在托盘图标的右键菜单里
  win.on('close', (event) => {
    if (quitting) return
    event.preventDefault()
    win.hide()
  })

  const sendMaximized = (maximized: boolean): void => {
    win.webContents.send(eventChannel('window', 'maximizedChange'), maximized)
  }
  win.on('maximize', () => sendMaximized(true))
  win.on('unmaximize', () => sendMaximized(false))

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })

  const devServer = process.env.ELECTRON_RENDERER_URL
  if (devServer) void win.loadURL(devServer)
  else void win.loadFile(join(__dirname, '../renderer/index.html'))

  return win
}
