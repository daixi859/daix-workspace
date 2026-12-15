import { app } from 'electron'
import { join } from 'node:path'
import { createDataService } from './data-service'
import { openWorkbenchDb, type WorkbenchDb } from './db'
import { createEmit } from './ipc/emit'
import { registerIpc } from './ipc/register'
import { Settings } from './settings'
import { Store } from './store'
import { cleanupPdfPreviews } from './pdf-preview'
import { createTray, destroyTray } from './tray'
import { createMainWindow, getMainWindow, markQuitting } from './window'

app.setAppUserModelId('com.daix.workspace')

/**
 * 库与设置要等 app ready 才能算出 userData；第二实例的事件可能早于 ready 触发，
 * 所以这里允许为空，空时直接不处理。
 */
let context: { db: WorkbenchDb; settings: Settings } | null = null

/** 托盘左键、第二实例、activate 都要把窗口叫回来，收拢成一处。 */
function showMainWindow(): void {
  const win = getMainWindow()
  if (!win) {
    if (!context) return
    createMainWindow(context.db, context.settings)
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
    const db = openWorkbenchDb(join(app.getPath('userData'), 'workbench.db'))
    const settings = new Settings(db)
    const store = new Store(db)
    context = { db, settings }
    const api = createDataService({ store, settings, db, emit: createEmit })
    registerIpc(api, () => settings.initial())
    createMainWindow(db, settings)
    createTray(showMainWindow)

    app.on('activate', () => {
      if (!getMainWindow()) createMainWindow(db, settings)
    })
  })

  // 退出前先放行 close：否则窗口会被上面的拦截留在托盘里，应用退不掉
  app.on('before-quit', () => {
    markQuitting()
    destroyTray()
  })

  // 退出前清掉 PDF 预览的临时文件；系统阅读器还占用的留到下次启动清理
  app.on('will-quit', () => cleanupPdfPreviews())

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
