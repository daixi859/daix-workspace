import type { WorkbenchApi } from '@shared/api'

/** 数据服务：取数与改数只走这里。原型阶段是主进程里的 mock，经 IPC 暴露。 */
export const service: WorkbenchApi = window.workbench
