/// <reference types="vite/client" />

// 副作用 import：让 surface.ts 的 declare module 进入类型程序（能力面声明合并，ADR 0012）
import './surface'
import type { WorkbenchSurface } from '@workbench/contracts/surface'

declare global {
  interface Window {
    workbench: WorkbenchSurface
  }
}

export {}
