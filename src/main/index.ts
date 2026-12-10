import { app, BrowserWindow } from 'electron'
import { createDataService } from './data-service'
import { createEmit } from './ipc/emit'
import { registerIpc } from './ipc/register'
import { settings } from './settings'
import { Store } from './store'
import { createTray, destroyTray } from './tray'
import { createMainWindow, markQuitting } from './window'

app.setAppUserModelId('com.daix.workspace')

/** 托盘左键、第二实例、activate 都要把窗口叫回来，收拢成一处。 */
function showMainWindow(): void {
  const win = BrowserWindow.getAllWindows()[0]
  if (!win) {
    createMainWindow()
    return
  }
  if (win.isMinimized()) win.restore()
  if (!win.isVisible()) win.show()
  win.focus()
}

// 只允许一个实例：两个实例同时写 workbench.db 会互相覆盖
const hasLock = app.requestSingleInstanceLock()
if (!hasLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    showMainWindow()
  })

  void app.whenReady().then(() => {
    const api = createDataService({ store: new Store(), settings, emit: createEmit })
    registerIpc(api, () => settings.initial())
    createMainWindow()
    createTray(showMainWindow)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })

  // 退出前先放行 close：否则窗口会被上面的拦截留在托盘里，应用退不掉
  app.on('before-quit', () => {
    markQuitting()
    destroyTray()
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
