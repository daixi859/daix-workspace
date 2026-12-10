/// <reference types="vite/client" />

import type { WorkbenchSurface } from '@main/data-service'

declare global {
  interface Window {
    workbench: WorkbenchSurface
  }
}

export {}
