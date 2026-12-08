import { BrowserWindow, nativeTheme, shell } from 'electron'
import { join } from 'node:path'
import { THEME_BACKGROUND, type Appearance } from '@shared/appearance'
import { settings } from './settings'

function isDark(theme: Appearance['theme']): boolean {
  return theme === 'dark' || (theme === 'system' && nativeTheme.shouldUseDarkColors)
}

/** 把外观同步给系统 UI：原生菜单、DevTools、窗口底色都跟着变。 */
export function applyAppearance(appearance: Appearance): void {
  nativeTheme.themeSource = appearance.theme
  const background = isDark(appearance.theme) ? THEME_BACKGROUND.dark : THEME_BACKGROUND.light
  for (const win of BrowserWindow.getAllWindows()) win.setBackgroundColor(background)
}

export function createMainWindow(): BrowserWindow {
  const { appearance } = settings.initial()
  nativeTheme.themeSource = appearance.theme

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    title: 'Daix Workspace',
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

  win.once('ready-to-show', () => win.show())

  const sendMaximized = (maximized: boolean): void => {
    win.webContents.send('window:maximized', maximized)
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
