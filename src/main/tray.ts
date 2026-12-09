import { app, Menu, nativeImage, Tray } from 'electron'
import { resourcePath } from './paths'

let tray: Tray | null = null

/**
 * 通知区域的常驻图标：关闭窗口后应用留在这里。
 * 左键单击叫回窗口，右键菜单里的「退出」才是真正的退出。
 */
export function createTray(onShow: () => void): void {
  if (tray !== null) return
  // Windows 下用 ico，系统会按 DPI 挑合适尺寸；缺失时退回 png 再缩放
  const ico = nativeImage.createFromPath(resourcePath('icon.ico'))
  const image = ico.isEmpty()
    ? nativeImage.createFromPath(resourcePath('icon.png')).resize({ width: 16, height: 16 })
    : ico
  tray = new Tray(image)
  tray.setToolTip('Workspace')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示主窗口', click: onShow },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() },
    ]),
  )
  tray.on('click', onShow)
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
