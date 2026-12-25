# AGENTS.md

命令、目录结构、模块机制与数据流见 [README.md](README.md)；这里只写流程纪律。

## 术语

写界面文案、命名标识符、写注释前，先查 [GLOSSARY.md](GLOSSARY.md)：概念一律用它的授权词（外壳、导航栏、模块清单、数据服务……），每条下的 _Avoid_ 列表是禁用词。

## 决定

`docs/adr/` 是已定之事（README「文档」一节有索引）。改动落在这些范围——标题栏、外观三层变量、模块注册表、本地数据服务、内置响应式、原生弹层——先读对应编号的 ADR；要推翻，先改 ADR 再改代码。

## 交付一条改动

`pnpm typecheck`、`pnpm lint` 与 `pnpm test` 通过即完成；改了窗口或外观，另跑 `pnpm smoke`，并用 `pnpm shot` 刷新 `docs/screenshots/`。

测试用 Node 内置的 `node --test`，不引入测试框架：每个包在自己根下有 `test/`，测试名用中文写行为。已在约定的接缝上测试——数据库迁移、Store 读写、契约清洗与纯函数、CRM 账期、模块清单校验；新写的纯规则优先挪出带副作用的模块（例如 `shell/manifest-check.ts`、`shell/align.ts`）再测。

## 纪律

- 跨模块数据从实体缓存（`packages/shell/src/data/entities.ts`）读，改数一律走数据服务；模块之间保持零 import（ADR 0003、0004）。
- 新增颜色、间距、圆角先进 `packages/shell/src/styles/tokens/` 对应层的设计变量，组件只引用变量（ADR 0002）；模块专属的组件变量放 `packages/module-<id>/src/renderer/` 下的 `.css`，用 `@layer tokens.component` 包住，由 `src/renderer/main.ts` 的样式入口拼进去（新模块导出 `./styles` 时，还要在 `src/renderer/styles.d.ts` 补一行声明）。
- 包边界即概念边界：`packages/contracts` 不含实现依赖，`packages/host` 不依赖 electron，`packages/module-*` 也不依赖 electron——需要 electron 的能力（safeStorage 加密、PDF 预览窗口）由 `src/main/index.ts` 实现并经 `DataServiceDeps` 注入。跨包引用只在各包 `dependencies` 里声明的范围内（ADR 0012）。
- **包边界由 `.oxlintrc.json` 的 `no-restricted-imports` 机械强制**：底层包不得依赖外壳或模块，外壳不得依赖任何模块与 `@renderer/*`/`@main/*`，模块之间零 import，模块不得引用组合根代码。违反会直接让 `pnpm lint` 失败。
- 通用工具（如 HTML 净化）进 `packages/shell/src/lib/` 而不是留在 `src/renderer/lib/`——留在应用里会让模块包反向依赖组合根。
- 第三方版本一律写 `"vue": "catalog:"`，不要在包内写具体版本号；`catalog:` 段在 `pnpm-workspace.yaml`。当前 pnpm 由根 `package.json` 的 `packageManager: "pnpm@11.29.0"` 经 corepack 固定，不要用系统 PATH 上的旧版本。
- 外壳不认识具体模块：清单由 `src/renderer/modules.ts` 经 `registerModules` 登记，`packages/shell` 里不出现任何 `@workbench/module-*` 的 import（ADR 0012）。
- `packages/shell/src/data/` 是全仓唯一直接碰 `window.workbench` 的目录；能力面类型由各包 host 入口 `declare module` 增补 `WorkbenchNamespaces`，不从主进程 `typeof` 推（ADR 0010、0012）。
- 包内相对 import 与包入口的 re-export 都写完整 `.ts` 扩展名（`allowImportingTsExtensions` 已开），这样 `node --test`、Vite、vue-tsc 三者能吃同一份源码——无扩展名的包根入口在 Node 原生 ESM 下会解析失败。类成员用显式 `#field` 而不是构造参数属性——Node 的 strip-only 类型擦除不支持后者。

## Agent skills

### Issue tracker

issue 与 spec 以 markdown 文件存放在本仓库的 `.scratch/<feature>/` 下（随仓库进 git）。见 `docs/agents/issue-tracker.md`。

### Triage labels

五个规范分类角色用中文标签：待分类、待补充、可交付智能体、需要人工、不予处理。见 `docs/agents/triage-labels.md`。

### Domain docs

单上下文：根目录一份 `GLOSSARY.md` + `docs/adr/`；`packages/` 是技术分层，不构成多上下文。见 `docs/agents/domain.md`。
