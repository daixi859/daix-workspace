# IPC 边界只传纯数据

概览定制（`OverviewState`）落库时踩过一个坑：只有第一次保存成功，之后的每次保存都抛 `An object could not be cloned`，界面上的选择还在、库里却没有，表象像保存竞态。根因是序列化边界：`ipcRenderer.invoke` 的参数走结构化克隆（V8 serializer），而 Vue 的 `ref` / `reactive` 状态是 Proxy，克隆直接抛错。更隐蔽的是另一半：经 contextBridge 从主进程返回的值是跨上下文对象，把它赋进 `ref` 后再展开传回 IPC，同样过不了克隆。所以第一次保存恰好成功——那时状态树里还是纯结构；第一次返回值进了状态树，坑才埋下。

我们决定：跨 IPC 边界的参数与返回值只允许纯数据（plain object、array、原始值）。调用 `service` 的地方在进出两侧各重建一次普通结构，见 `shell/overview.ts` 的 `cloneState`——传给 IPC 前重建，把返回值存回状态前再重建。对照 `state.ts` 的 `saveModules`：它传的数组由原始值重建（`[...order]`、`filter` 的结果），天然安全；反例是对象级展开 `{ ...state }`，它会保留属性里的 Proxy 引用，只换掉一个字段救不了其余字段。

备选：

- **`toRaw`**：只解开一层 reactive，深层属性仍是 Proxy，对跨上下文对象也无能为力；而且需要每个调用点记得包一层，规则不如「进出各重建」直白。
- **`JSON.parse(JSON.stringify(...))`**：结果确实是纯数据，但丢 `undefined` 与日期等类型语义，也掩盖了「边界要重建」这件事本身；重建是几个字段的展开，成本可忽略。

后果：新增 IPC 能力时，渲染侧的调用点负责纯化，preload 与 handler 不用关心；「偶发保存失败」这类问题只剩真实的 IPC 错误一种来源；排错时先看边界两侧的对象是不是普通结构，再查别的。