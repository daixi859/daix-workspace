import { app } from 'electron'
import { join } from 'node:path'

/**
 * 仓库根下的 resources/：开发时直接从项目根读，打包后由安装包放到 resources 目录。
 * 任务栏与托盘图标都走这里，两条路径才不会各写一份。
 */
export function resourcePath(name: string): string {
  return app.isPackaged
    ? join(process.resourcesPath, name)
    : join(app.getAppPath(), 'resources', name)
}
