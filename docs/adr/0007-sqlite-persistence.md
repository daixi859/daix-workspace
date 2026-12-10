# 持久化统一进 SQLite（面板状态除外）

工作台的持久化原本分散在 `mock-data.json`（演示数据）与 `settings.json`（外观与模块开关）两个整文件 JSON 里，窗口大小与位置则完全没有持久化。我们决定把除模块面板状态外的全部持久化统一进 `userData/workbench.db` 一个 SQLite 文件：实体按「一张表一个实体、每行 `id` + `data`(JSON)」存，应用级状态（外观、模块开关、窗口几何）存 `app_kv` 表，结构由启动时按序号执行的迁移数组管理。实现用 Electron 内置的 `node:sqlite`，不引入任何新的依赖。

备选：

- **better-sqlite3**：功能等价，但要 electron-rebuild 与 pnpm 的 `onlyBuiltDependencies` 条目，这台机器直连官方源下载原生二进制会超时（见 README「环境相关的三件事」）。
- **全关系化**（每字段一列加标签关联表）：外部工具可以直接查、约束更硬，但行与实体的映射代码多，级联规则（文档树删除、标签过滤）要拆到 schema 与代码两处；demo 阶段字段还在变，每次都要迁移。
- **保持多个 JSON 文件**：够用，但原子性靠各自手写 tmp+rename，迁移与备份没有统一的故事；窗口状态还得再添一个文件。

选 JSON 列的代价是 SQL 层看不见字段。需要筛选或排序时，用 SQLite 的 JSON 函数（`json_extract`）加表达式索引补上，对写入格式是纯加法迁移。`node:sqlite` 仍标实验性，若 API 变化，换 better-sqlite3 只动 `db.ts` 一个文件。

后果：实体字段的增减不再需要迁移；取数只有全量 snapshot 一种，SQL 查询能力按需兑现；窗口状态在调整后防抖落库、关闭时同步补写，恢复前校验窗口落在某个显示器的可见范围内，最大化状态单独记录；`:memory:` 库让存储层可以在纯 Node 测试里验证；旧版 `settings.json` 与 `mock-data.json` 在首次启动时自动迁入并删除原文件。

例外：模块页左右面板的开合与拖动宽度不进数据库，按模块存在渲染进程的 `localStorage`（键 `workbench:panels:<模块 id>`）。它只影响本机界面，又需要随模块视图卸载后保留，和 SQLite 里的实体、设置无关；旧版 `settings.layout` 里的全局宽度只作为模块第一次打开时的默认值读取，不再写回。
