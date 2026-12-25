/** 应用级能力：快照、版本信息、外部链接。 */
import { app, shell } from 'electron'
import { join } from 'node:path'
import type { AppInfo, Snapshot } from '@workbench/contracts/types'
import type { Store } from '@workbench/module-docs/host'

export class AppService {
  constructor(private readonly store: Store) {}

  snapshot(): Snapshot {
    return this.store.snapshot()
  }

  info(): AppInfo {
    return {
      version: process.env.npm_package_version ?? '0.1.0',
      electron: process.versions.electron,
      chromium: process.versions.chrome,
      node: process.versions.node,
      v8: process.versions.v8,
      storagePath: join(app.getPath('userData'), 'workbench.db'),
    }
  }

  /** 只放行 https，其它协议忽略。 */
  async openExternal(url: string): Promise<void> {
    if (typeof url === 'string' && url.startsWith('https://')) await shell.openExternal(url)
  }
}
