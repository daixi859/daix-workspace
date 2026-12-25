/** 服务类向渲染进程推事件的入口；由主进程按命名空间绑定到具体通道。 */
export type Emit = (event: string, payload: unknown) => void
