/** 窗口控制：最小化、最大化、关闭。窗口事件由 window.ts 直接推送。 */
import { BrowserWindow } from 'electron'

function currentWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

export class WindowService {
  minimize(): void {
    currentWindow()?.minimize()
  }

  toggleMaximize(): void {
    const win = currentWindow()
    if (!win) return
    if (win.isMaximized()) win.unmaximize()
    else win.maximize()
  }

  close(): void {
    currentWindow()?.close()
  }

  isMaximized(): boolean {
    return currentWindow()?.isMaximized() ?? false
  }

  /** 订阅：主进程不执行，预加载把它接到 window:event:maximized-change。 */
  onMaximizedChange(_listener: (maximized: boolean) => void): () => void {
    throw new Error('订阅在预加载侧实现')
  }
}
