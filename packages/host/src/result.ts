/** 结果信封：服务层抛错统一转成结构，渲染端按字段分流，不需要 try/catch。 */
import type { OpResult } from '@workbench/contracts/types'

/** 可被界面分流的结构化错误：登录态失效、缺配置。各服务直接抛它。 */
export class IpcError extends Error {
  readonly unauthenticated: boolean
  readonly needsSetup: boolean

  constructor(message: string, options: { unauthenticated?: boolean; needsSetup?: boolean } = {}) {
    super(message)
    this.name = 'IpcError'
    this.unauthenticated = options.unauthenticated === true
    this.needsSetup = options.needsSetup === true
  }
}

export async function opResult<T>(run: () => T | Promise<T>): Promise<OpResult<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    if (error instanceof IpcError) {
      return {
        ok: false,
        message: error.message,
        unauthenticated: error.unauthenticated,
        needsSetup: error.needsSetup,
      }
    }
    return { ok: false, message: error instanceof Error ? error.message : String(error) }
  }
}
