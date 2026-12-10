# 库句柄显式注入，不再 import 时自建

`src/main/db.ts` 原来在模块加载时就把 `userData/workbench.db` 打开、跑完迁移，再把连接导出成模块级常量，`kvGet` / `kvSet` 与各处 import 它的文件都闭包这份连接。问题不在「只开一个库」，而在接缝在模块加载那一刻就闭合了：谁 `import` 谁就连带开库，依赖顺序由 import 语句隐式决定，`settings.ts` 还在 import 时顺手 `new Settings()`；同一个进程里拿不到第二个库实例，存储层没法用 `:memory:` 在纯 Node 里测。

我们决定把库变成显式句柄：`db.ts` 只导出 `WorkbenchDb` 接口与 `openWorkbenchDb(file)`，开库、PRAGMA、迁移与 `app_kv` 的读写都收在这个函数里，句柄带 `exec` / `prepare` / `transaction` / `kvGet` / `kvSet`。`src/main/index.ts` 在 `app.whenReady()` 里算出 `userData/workbench.db` 并开库，再把它依次交给 `Store`、`Settings` 与 `createDataService()`；服务类与它们依赖的模块函数都只认参数，不再 import 连接或单例，任何模块被 import 都不再有开库的副作用。`transaction` 用 BEGIN / COMMIT / ROLLBACK 实现，`Store` 里原先那份私有实现与社群归档里手写的 BEGIN / COMMIT 都换成它，写事务只有一种写法。

备选是继续用模块级连接、只把 `:memory:` 做成环境变量开关，或引入依赖注入容器：前者测不到同一份代码的多个库实例，后者为一个连接加一层间接，收益不对等。

与 ADR 0007 的关系：仍然只落 `userData/workbench.db` 一个文件，仍然按序号迁移，`PRAGMA journal_mode = WAL`、`synchronous = NORMAL` 与 schema 内容都不变；变的只是「谁、在什么时候拿到连接」。

后果：依赖都从组合根流下去，`index.ts` 是唯一知道库文件在哪的地方；服务类与模块函数多一个 `db` 参数，调用链要逐层传（CRM 凭证、PLM 配置、代理、窗口状态、社群归档都是这样）；第二实例的事件若早于 ready，拿不到库与设置，直接忽略。存储层可以在测试里 `openWorkbenchDb(':memory:')` 起一个隔离库；社区归档的三条 INSERT 从模块顶层挪进写入函数，按页 prepare 一次。
