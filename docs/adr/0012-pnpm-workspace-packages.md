# 拆成 pnpm 工作区多包，模块各自成包

模块之间的零 import 已经守住了，但边界只活在目录约定与评审里：`src/renderer/modules/` 下六个目录挨在一起，谁也拦不住一次跨模块引用；`src/shared/types.ts` 把六个模块 id 写死成字面量联合，新增模块要改共享包；主进程里文档、CRM、服务管理的服务类与外壳服务同居一层。工作台 18k 行代码里，模块占 8.7k、外壳与界面组件占 3.6k、主进程占 4.8k，已经到了靠人记边界的上限。

我们决定拆成 pnpm 工作区多包，让包边界就是概念边界：

```
src/                       组合根：main 入口、window、tray、pdf-preview、ipc 注册、modules.ts、scripts
packages/contracts/        纯 TS 契约：领域类型、通道规则、外观、树与日期等纯函数、WorkbenchNamespaces 声明位
packages/host/             主进程平台底层：WorkbenchDb 接口、openWorkbenchDb(file, migrations)、Emit
packages/shell/            外观与设计变量、界面组件、模块页骨架、外壳状态、注册表容器、
                           概览与设置两个 locked 模块，以及 src/data/（数据服务、实体缓存、派生选择器）
packages/module-docs/      renderer（含四张概览卡）+ host（Documents/Tags 服务、Store、演示数据）
packages/module-crm/       renderer + host
packages/module-services/  renderer + host
packages/module-community/ renderer（含 component/community.css）+ host（归档 DDL 与拉取）
```

依赖方向只有两条，都由「谁能拿到谁」决定，不是为了目录好看：

- 主进程侧：`contracts ← host ← src（组合根）`
- 渲染侧：`contracts ← shell ← module-*`，模块之间仍然零依赖

渲染侧的数据入口不单独成包，作为 `packages/shell/src/data/` 存在——它只有 139 行，「只有一个文件能碰 IPC」这条不变量靠包内目录纪律维持即可，不必为此多一个包。相应地，只被 docs 使用的派生选择器（`selectors.ts`）移进 `module-docs`，`src/data/` 只留数据服务客户端与实体缓存。

四条配套机制：

**注册表依赖倒置。** 外壳不再 `import` 模块清单。`packages/shell` 只导出可写容器 `registerModules(manifests)` 与 `manifestById`，路由改成 `createRouter(manifests)` 工厂；模块的收集处收敛到 `src/renderer/modules.ts` 一个文件。启动校验从「必须凑齐硬编码的 `MODULE_IDS`」改成「id 唯一、路由首段与 id 一致、`overview` 与 `settings` 必须存在且 `locked`」。

**能力面声明合并。** 服务类分散到各包的 host 入口后，`WorkbenchSurface` 不能由 `typeof createDataService()` 一处推出。改成 `contracts` 声明空的 `interface WorkbenchNamespaces {}`，每个包用 `declare module` 增补自己的命名空间，`shell/src/data` 用 `Surface<WorkbenchNamespaces>` 得出 `WorkbenchSurface`。类型改写的逻辑仍然只写一遍，ADR 0010「没有第二份接口声明」不破。

**源码包，不做 per-package build。** 每个包的 `exports` 与 `types` 都指向 `src/*.ts`，没有 dist、没有 `.d.ts`、没有构建步骤；消费者只有 electron-vite 一个，它本来就把三层全部 bundle 进 `out/`。加一层构建只增加等待与 stale-dist 类故障。

**版本统一走 `catalog:`。** `pnpm-workspace.yaml` 里声明 vue、lucide、typescript 等的单一版本，各包写 `"vue": "catalog:"`。多包下出现两份 vue 实例会让响应式跨实例失效，这是拆包最经典的坑，靠 dedupe 碰巧对上不算保证。

主进程侧另有两条注入纪律的延伸，与 ADR 0011 同源：`packages/host` 不依赖 electron，`Settings` 的 `userData` 路径由组合根传入；`openPdfPreview` 与 `resourcePath` 这类需要 electron 的能力留在 `src/`，经 `DataServiceDeps` 注入给需要的服务类，而不是让包去依赖 electron。

备选是保持单包只加 lint 规则、每个模块各自一个仓库、以及构建包（每包 `tsc` 出 dist 与类型声明）。单包加 lint 拦不住共享包感知业务模块，模块 id 的硬编码清单也仍然要改共享包；每模块一仓会失去原子提交与统一的 `typecheck`；构建包多一层产物同步，消费者却只有一个。ADR 0003 当年以「独立包带来工作区链接、构建顺序与打包配置」否决了 monorepo 独立包——原型的量级下这个判断是对的，现在模块零 import 已经成立、共享包开始感知业务，代价与收益调换了位置。

后果：新增一个模块 = 新建一个包 + 在 `src/renderer/modules.ts` 加一行，外壳零修改。`@shared/types` 里的 `ModuleId` 从字面量联合放宽为 `string`，id 合法性只由启动校验一处负责——字面量联合原本是那份校验的冗余第二真相，拆包正好去掉。模块包对外只导出清单（默认路径）与 host 入口（`./host` 子路径），模块对 `shell` 的界面组件依赖是正常的，限制的是模块之间的相互引用。外壳包同时承载「界面组件 + 外壳状态 + 数据入口」三件事，`src/data/` 是其中唯一碰 IPC 的目录，这条不变量靠包内目录纪律维持（与 ADR 0005 把全局状态拆成模块级单例的思路一致）。`Doc` / `Tag` / `Snapshot` 进 `contracts` 而不是随 docs 走，因为 GLOSSARY 已把标签定义为「全工作台共享的分类标记」、设置模块也在读写它。CSS 分层顺序仍由 `@layer` 声明在 shell 里唯一给出，模块只能往 `tokens.component` 层里加自己的变量（社群卡片变量就是这样搬进 `module-community` 的）。

`productName` 仍是 `Workspace`，`userData` 路径保持不变——改名会让已有的 `workbench.db` 失联，那是另一次需要数据迁移的改动。测试与脚本按 `pnpm typecheck` / `pnpm lint` / `pnpm smoke` / `pnpm shot` 的现有命令名保留在根。

## 完成情况与后来补上的约束

三个阶段于 2026-12-25 全部完成：`contracts`、`host`、`shell`、`module-docs`、`module-crm`、`module-services`、`module-community` 七个包，模块之间零依赖。落地过程中被测试与构建逼出四条原方案没写到的约束：

1. **`pnpm-workspace.yaml` 要有 `catalog:`**。原方案说了要统一版本，实际必须落到 `catalog:` 段，且各模块包要把 `vue`、`@lucide/vue`（docs 还有 `vue-router`、`markdown-it`）写进自己的 `dependencies`。漏声明也能跑，但那是靠向上查找根 `node_modules` 白嫖——包边界就只剩装饰作用。
2. **`package.json` 要有 `packageManager: "pnpm@11.29.0"`**。这台机器 PATH 上的 pnpm 是 8.15.9，它会静默写出 8 的 lockfile、并用 `onlyBuiltDependencies` 这类已废弃的键；`catalog:` 在 pnpm 8 下直接报「不被任何 resolver 支持」。用 corepack 按该字段激活 11 之后才稳定。
3. **包内相对 import 要写完整 `.ts` 扩展名，并开 `allowImportingTsExtensions`**。`node --test` 直接跑 `.ts` 时，Node 的 ESM 解析不补扩展名；Vite 与 vue-tsc 都能接受带扩展名的写法，两边因此能共用同一份源码。
4. **Node 的 strip-only 类型擦除不支持构造参数属性**。`constructor(private readonly db: WorkbenchDb)` 会让 `node --test` 直接语法报错，涉及到的类改成显式 `#field` 加构造赋值——这同时让 `#` 字段不会进 IPC 方法清单（ADR 0010）。

还有两处属于原方案判断需要修正：`Store` 不属于 `host` 而属于 `module-docs`（它是 documents/tags 两张表的实现），迁移清单的 DDL 随之按包拆分（`DOCS_DDL`、`COMMUNITY_DDL` 各归各包，`app_kv` 留作外壳自己的）；`crm` 与 `community` 需要的 electron 能力（safeStorage 加密、PDF 预览窗口）确实由组合根注入，但 `crm` 的调用链太深（`crmRequest → doLogin → getCrmAccount`），最终用的是模块级单例而非逐层传参——与 ADR 0005 的既有习惯一致，代价是同一进程里无法并存两个用不同能力构造的 `CrmService`。

对抗性审查又找出三处收尾时漏掉的：

5. **模块包仍在引用应用私有代码**。`module-community` 的 `PostCard.vue` 用 `@renderer/lib/sanitize-html`——那是 `src/renderer/lib/` 下的应用实现，模块包既没声明也解析不到，能跑只因 `electron.vite.config.ts` 的 alias 与 `tsconfig.json` 的 paths。HTML 净化是通用工具，已移进 `packages/shell/src/lib/`。
6. **包根入口的 re-export 没带 `.ts` 扩展名**。`contracts` 与 `host` 的 `src/index.ts` 写 `export * from './types'`，Node 原生 ESM 解析不到——虽然当前所有消费方都走深路径（`@workbench/host/db`），但这是同一个项目里两套写法。已统一。
7. **边界此前只靠约定**。pnpm 的提升默认让任意包能解析未声明的依赖，`pnpm typecheck`/`lint`/`test` 都拦不住越界。现在 `.oxlintrc.json` 用 `no-restricted-imports` 按目录强制四条：底层包不得依赖外壳或模块、外壳不得依赖模块与组合根代码、模块之间零 import、模块不得引用组合根。每条带一句中文说明，违规时直接告诉人该往哪走。根 `package.json` 里三个根代码用不到的依赖（`vue-router`、`@lucide/vue`、`markdown-it`）也一并删掉——它们让根看着像个什么都有的地方。
