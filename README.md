# Workspace

只支持桌面的模块化工作台：一个外壳加七个模块（概览、CRM、文档、服务管理、里海的朋友们、2D 游戏开发、设置），外观完全由 CSS 自定义属性驱动，数据统一存本机 SQLite。

![概览](docs/screenshots/01-overview-dark.png)

| 文档                                  | 文档检查器                                        |
| ------------------------------------- | ------------------------------------------------- |
| ![文档](docs/screenshots/02-docs.png) | ![检查器](docs/screenshots/03-docs-inspector.png) |

| 服务管理                                      | 代理配置                                   |
| --------------------------------------------- | ------------------------------------------ |
| ![服务管理](docs/screenshots/06-services.png) | ![代理配置](docs/screenshots/07-proxy.png) |

## 技术栈

| 项                         | 版本            | 说明                               |
| -------------------------- | --------------- | ---------------------------------- |
| Electron                   | 45.6.1          | Chromium 156 / Node 24             |
| node:sqlite                | SQLite 3.54.1   | Node 24 内置，持久化零新依赖       |
| Vue                        | 3.5.47          | 3.6 仍是 RC，不上                  |
| TypeScript                 | 6.0.3           | 见下方「为什么不是 TS 7」          |
| Vite                       | 8.4.2           | Rolldown + Oxc                     |
| electron-vite              | 6.0.0           | 主进程 / 预加载 / 渲染进程一套配置 |
| vue-router                 | 5.6.1           | 哈希路由                           |
| markdown-it                | 15.0.3          | 文档预览、译文渲染                 |
| katex                      | 0.19.4          | 译文公式                           |
| react / react-dom          | 19.3.1          | 交互实验（来自 2dgd-study）        |
| @lucide/vue                | 1.89.0          | 图标（lucide 的 Vue 包）           |
| @fontsource-variable/inter | 5.3.1           | 拉丁字符与数字                     |
| oxlint / prettier          | 1.97.0 / 3.10.2 | 规范                               |

没有组件库、没有 CSS 框架、没有状态管理库。

## 快速开始

```bash
pnpm install
pnpm dev      # 启动 Vite 开发服务器与 Electron 窗口
pnpm build    # 产出 out/main、out/preload、out/renderer
pnpm shot     # 用 Playwright 驱动真实窗口，产出 docs/screenshots/*.png
pnpm dist     # 打 Windows 安装版与便携版，产物在 dist/
```

检查：

```bash
pnpm typecheck   # vue-tsc + tsc
pnpm lint        # oxlint
pnpm format      # prettier
pnpm smoke       # 驱动真实窗口做一次功能冒烟（新建文档、切主题、禁用模块、窗口尺寸持久化、重启后仍在）
```

### 环境相关的四件事

1. **`ELECTRON_RUN_AS_NODE=1`**：这台机器的终端里带着这个变量，Electron 会以纯 Node 运行、窗口起不来。`pnpm dev` 走的是 `scripts/dev.mjs`，会在启动前清掉它。自己写启动脚本时注意同样处理。
2. **`.npmrc` 指向 npmmirror**：从这台机器直连 registry.npmjs.org 下载大包只有 100 KB/s 上下，pnpm 会超时失败（rolldown 原生包、oxlint 二进制都卡在这里）。项目里的 `.npmrc` 换成了阿里云镜像；`pnpm-lock.yaml` 里只有 integrity 哈希、没有镜像地址，所以换回官方源也能装。不想要镜像时删掉这个文件即可。
3. **`pnpm-workspace.yaml`**：pnpm 11 把设置从 package.json 挪到了这里。里面放了 `allowBuilds`（构建白名单，pnpm 11 起 `onlyBuiltDependencies` 已被忽略；electron 的二进制仍由根 `postinstall` 下载）和两条 `minimumReleaseAgeExclude`（vite 8.4.2 与 @lucide/vue 1.89.0 发布不足一天，撞上 pnpm 的最小发布时长策略；pnpm 首次安装时自动写入）。
4. **`@workbench/*` 在 `devDependencies` 里**：它们是工作区源码包，`exports` 直指 `src/*.ts`，没有构建步骤（ADR 0012）。放在 `dependencies` 里会被 electron-vite 的 `externalizeDepsPlugin` 外部化，打出来的 `out/main/index.js` 变成 `require('@workbench/host')`，而安装包里没有 `node_modules`，运行即报 `MODULE_NOT_FOUND`。

### 为什么不是 TS 7

`typescript@7.0.2` 是 Go 重写版，npm 包里只有 `tsc` 二进制，没有 `lib/typescript.js`，而 `vue-tsc` 依赖的 `@volar/typescript` 明确要求 `typescript <7`。用 TS 7 就失去单文件组件（SFC）的类型检查。这里锁 `6.0.3`（最后一个 JS 版），等 Volar 4 发布后再升。

## 打包

```bash
pnpm dist       # 安装版 + 便携版，产物在 dist/
pnpm dist:dir   # 只解出免安装目录 dist/win-unpacked，用来快速验证
```

- 配置在 `electron-builder.yml`：NSIS 安装版（可选安装目录、建桌面与开始菜单快捷方式）和 portable 便携版各一份。
- 主进程、预加载与渲染层都已由 electron-vite 打成 bundle，`files` 因此排除了 `node_modules`，包体只含 `out/` 与 `package.json`。
- `electronDist` 指向 `node_modules/electron/dist`，用的是开发时的同一个运行时，离线也能打。重装依赖后该目录可能被清掉，先跑 `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ node node_modules/electron/install.js` 补回：直连默认源会 fetch failed，带镜像地址能命中本机的下载缓存。
- 图标在 `resources/`，由 `extraResources` 放到安装包的 `resources` 根目录；`resourcePath()` 开发时读项目根，打包后读 `process.resourcesPath`。

## 关闭与退出

点窗口的关闭按钮只是把窗口收进通知区域的托盘图标，应用继续运行；托盘图标左键单击叫回窗口，右键菜单里有「显示主窗口」与「退出」。

退出要走 `app.quit()`：`before-quit` 里先 `markQuitting()` 打标记，`close` 事件才放行，否则窗口会被拦截、应用退不掉。

## 目录结构

```
packages/
├─ contracts/      契约：领域类型、通道规则、外观、树与日期等纯函数、能力面声明位（无实现依赖）
├─ host/           宿主：主进程平台底层（WorkbenchDb 接口、openWorkbenchDb、Emit、结果信封、JSON 取值）
├─ shell/          外壳：设计变量与基础样式、界面组件、模块页骨架、外壳状态、数据入口，
│                  以及概览与设置两个 locked 模块
│  └─ src/
│     ├─ styles/       设计变量（primitive → semantic → component）与基础样式
│     ├─ ui/           手写的界面组件（菜单与弹层用平台原生能力）
│     ├─ shell/        标题栏、导航栏、模块页内容区、有序视图、注册表、路由工厂、外壳状态
│     ├─ data/         数据服务客户端、实体缓存（全仓唯一直接碰 window.workbench 的目录）
│     ├─ composables/  界面通用组合式函数
│     └─ modules/      概览与设置（locked，随外壳走）
├─ module-docs/     文档：renderer（文档树、四张概览卡）+ host（Store、Documents/Tags 服务、演示数据、建表 DDL）
├─ module-crm/      CRM：renderer（任务、工时、加班）+ host（CrmService）
├─ module-services/ 服务管理：renderer（服务、日志、代理、端口）+ host（PlmService、ProxyService、nginx、端口扫描与 PLM 配置）
├─ module-community/ 里海的朋友们：renderer（动态流、评论、拉取，含专属设计变量）+ host（CommunityService、归档 DDL）
└─ module-2dgd/     2D 游戏开发：renderer（译文、28 个 React/Canvas 交互实验，静态内容无 host）
src/
├─ main/            组合根：窗口、托盘、PDF 预览、IPC 注册、迁移清单、装配数据服务
│  ├─ index.ts      应用生命周期：开库、注入依赖与能力、注册服务
│  ├─ window.ts     无边框窗口、系统主题同步、窗口状态持久化
│  ├─ migrations.ts 迁移清单（序号是唯一真相，DDL 由各包给出）
│  ├─ settings.ts   外观与模块开关（存 app_kv）
│  ├─ data-service/ 装配点：把各包 host 入口的服务类组成命名空间（app、appearance、modules、overview、window 在这里；其余来自模块包）
│  ├─ ipc/          从服务类现算通道名并注册 handler；事件发送器
│  └─ lib/          需要 electron 的应用侧能力：加密、PDF 预览窗口
├─ preload/         按主进程给的方法清单现拼 window.workbench
└─ renderer/
   ├─ main.ts       组合根：登记模块清单、建路由、挂载应用
   ├─ modules.ts    模块清单的收集处（新增模块在这里加一行）
   ├─ surface.ts    本应用的三个命名空间挂到能力面上（模块的由各包 host 入口声明）
   ├─ App.vue       外壳组件
   └─ lib/          文本等小工具（日期工具已移入 contracts）
```

多包结构见 [ADR 0012](docs/adr/0012-pnpm-workspace-packages.md)：包边界即概念边界，渲染侧依赖方向是 `contracts ← shell ← module-*`，模块之间仍然零 import。**外壳不再 import 任何模块**——清单由 `src/renderer/modules.ts` 经 `registerModules` 交进去，路由是 `createAppRouter()` 现建的。各业务模块各自成包；有本机数据的模块各带 `renderer` 与 `host` 两个入口（2D 游戏开发只有 `renderer`）；需要 electron 的能力（加密、PDF 预览窗口）由组合根实现并注入，包本身不碰 electron。第三方依赖版本统一在 `pnpm-workspace.yaml` 的 `catalog:` 里，各包写 `"vue": "catalog:"`。

## 持久化

除模块面板状态外，全部持久化只落 `userData/workbench.db` 一个文件（`node:sqlite`，WAL 模式），见 [ADR 0007](docs/adr/0007-sqlite-persistence.md)：

- **实体表** `documents`、`tags`：每行 `id + data(JSON)`，一个实体一行；要 SQL 筛选时用 SQLite 的 JSON 函数加表达式索引，写入格式不用动。
- **社群归档** `community_posts`、`community_comments`、`community_post_raw`：动态、评论、接口原始响应各一张表，启动迁移时建好；历史数据由一次性脚本迁入（见 [ADR 0008](docs/adr/0008-community-archive.md)）。
- **`app_kv`**：`settings`（外观、模块开关与概览卡片定制）、`window`（窗口几何与是否最大化）。
- **`schema_migrations`**：启动时按序号补跑迁移数组。
- **模块面板状态**：存渲染进程的 `localStorage`（键 `workbench:panels:<模块 id>`），记录该模块侧边栏与检查器的开合和拖动宽度；模块视图卸载后保留，跨重启仍在。模块第一次打开时，沿用旧版存在 `settings.layout` 里的全局宽度作默认值；该旧值只读，新状态不再写回。

首次启动遇到旧版 `settings.json` / `mock-data.json` 会自动迁入数据库并删除原文件。窗口大小与位置在调整后 500ms 落库、关闭时同步补写；下次启动先校验窗口落在某个显示器的可见范围内再还原，最大化状态单独记录（还原尺寸只在非最大化时写）。

## 设计变量

三层，用 `@layer` 固定覆盖顺序：`tokens.primitive`（色板与尺度）→ `tokens.semantic`（按用途命名，亮暗用 `light-dark()` 同时给出两个值）→ `tokens.component`（按钮、输入框、菜单等组件变量）。

- **主题**：`<meta name="color-scheme">` 由脚本切换，CSS 用 `:root:has(> head > meta[name='color-scheme'][content='dark'])` 映射成 `color-scheme`，因此 `light-dark()` 会自动给出另一套值。默认暗色，可跟随系统。
- **强调色**：青瓷（默认）、琥珀、珊瑚、堇紫、钴蓝。只影响选中、主操作、焦点环、进度四处。
- **密度 / 圆角 / 字号**：密度三档、圆角四档都是离散整数像素；字号四档只改文字，不改布局。
- **字体**：界面字体与代码字体（日志、代码块等等宽内容）都可在设置里自填（逗号分隔多个），用户栈在前、默认栈兜底——缺字回退到 Inter 与系统中文；留空恢复默认。
- **日志颜色**：服务日志的 ANSI 16 色映射成一组 `--ansi-*` 语义变量，亮暗各一套；256 色与真彩色由子进程指定，直接用内联色值，不改写。
- **1 个设备像素**：`--hairline: calc(1px / var(--dpr))`，`--dpr` 由脚本按 `devicePixelRatio` 写回，125% / 150% 缩放下边框不发虚。

新增主题色只需要：在 `palette.css` 加一组台阶，在 `accent.css` 加一个 `[data-accent]` 块，并把选项加进 `shared/appearance.ts`。

## 模块机制

每个模块是一个目录，导出 `ModuleManifest`：

```ts
{
  id, title, icon, locked?,
  settingsSections?,    // 模块自己的设置分区，随模块启用而出现
  overviewCards?,       // 模块的概览卡片（id / label / component / span），随模块启用而出现
  reveal?,              // 从别的模块打开某个实体
  routes,               // 路由
}
```

`src/renderer/modules/index.ts` 是唯一的收集处，`shell/registry.ts` 据此生成导航栏与路由；清单缺项、id 重复或路由首段与 id 不符时启动即报错，不留给导航栏静默过滤。模块之间不互相引用：模块需要的跨模块数据都从共享的实体缓存读（见 `data/entities.ts`），改数都走数据服务。

模块页的工具栏、左右栏与状态栏不由清单声明，每个模块视图用公共的 `Content` 组件（`shell/components/Content.vue`）自己搭：侧边栏与检查器是插槽，状态条目是 `status` 属性。`Content` 的工具栏从左到右是：侧边栏开关、模块标题、模块自己的工具、检查器开关；没有标题的页面由模块自己的内容占住中间，开关留在工具栏两端。面板的开合与宽度按模块存在 `shell/panel-state.ts` 的模块级单例里，并持久化到 `localStorage`，切走再切回来保持原样。

设置的「模块」页可以启用 / 禁用、调整顺序。被禁用的模块会从导航栏和路由里一起消失，数据保留；概览与设置固定不可动。

模块需要的配置页由模块自己用清单里的 `settingsSections` 注册（CRM 的账号与钉钉考勤地址就是这样注册的），不由设置模块硬编码；模块被禁用后该分区一并消失，配置本身仍留在本机。

概览页同理：各模块用清单里的 `overviewCards` 注册卡片（`{ id, label, component, span }`，span 是概览页 3 列栅格里的列跨度，label 供概览设置指代这张卡），概览模块只负责栅格排版，不认识任何模块；模块被禁用后卡片随之消失。概览页头部右侧的「概览设置」可以隐藏卡片、调整卡片顺序。状态栏不再汇总到概览页：每个模块页在内容区底部显示自己的条目，概览页没有状态栏。合并、过滤、移动的规则在 `shell/ordered-view.ts`（目前只有卡片一个 adapter），外壳侧的派生与动作在 `shell/overview.ts`，定制存进 `app_kv` 的 `settings` 键。

`packages/module-2dgd` 的正文与插图来自单独的译本仓库 `2dgd-study`，同步时整份拷进包内，运行时不读外部目录：

```bash
pnpm --filter @workbench/module-2dgd sync D:/workspace/mycode/2dgd-study/book
pnpm --filter @workbench/module-2dgd sync:demos D:/workspace/mycode/2dgd-study
```

前者生成 `src/renderer/book/{registry,images}.ts` 与 `content/manifest.json`；后者把 28 个 React/Canvas 实验连 core/UI 一起同步进来，生成 `demos/registry.ts` 与作用域化的 `demos/study.css`（实验在影子 DOM 里渲染，不污染工作台样式）。译文、实验与原书均按 CC BY-NC-SA 4.0 收录，出处写在模块 README。

## 数据流

```
模块 ──读──▶ 实体缓存（渲染进程，shallowRef + computed）
  └──写──▶ 数据服务（window.workbench.documents.update 等）
             └─ IPC ─▶ 主进程 SQLite（workbench.db）
                        （返回更新后的实体）──▶ 实体缓存换掉那一条
```

数据服务的本体是 `src/main/data-service/` 里的类，`createDataService()` 一处列出全部命名空间；`src/main/ipc/register.ts` 遍历它们的公共方法注册 `命名空间:方法名`，预加载用同一份清单现拼 `window.workbench`，所以没有第二份接口声明。渲染侧的能力面类型 `WorkbenchSurface` 由服务类推导（`import type`，不把主进程代码打包进渲染进程），见 [ADR 0010](docs/adr/0010-data-service-classes.md)。

标签统计、概览指标等派生值都是 `computed` 从实体缓存实时算，不单独存一份。外观、模块开关与概览卡片定制存在 `app_kv` 的 `settings` 键；模块面板的开合与宽度存 `localStorage`；文档与标签的演示数据存在实体表里，重启后仍在，可以在「设置 → 关于 → 恢复演示数据」里重置。跨 IPC 只传纯数据——reactive 代理与 IPC 返回的跨上下文对象过不了结构化克隆，见 [ADR 0009](docs/adr/0009-ipc-plain-data.md)。

CRM 的远端只读数据（迭代任务、加班、未提交登记）在会话内全局缓存，请求序号、在途复用与写后失效都收在 `modules/crm/remote.ts`：进页面时没有数据才自动请求，手动刷新、切换周期不受限；填工时、标记完成这类写操作只声明失效范围，由远端模块决定重新拉取哪一份。

「里海的朋友们」是例外：动态与评论体量大，不放进实体缓存，由数据服务提供分页查询，接口原始响应单独存放（见 [ADR 0008](docs/adr/0008-community-archive.md)）。渲染侧的分页协议（页码、请求序号、去重、评论预览合并、滚动复位）收在 `modules/community/post-list.ts`，拉取进度与结束后的重读收在 `modules/community/pull.ts`。

## 菜单键盘

菜单：`↑` `↓` `Home` `End` 移动，`Enter` 执行，`Esc` 关闭并把焦点还给触发按钮；`Tab` 直接离开菜单。

## 这一版没做的

- 打包与签名（electron-builder 未配置）
- 通知中心与提醒
- 国际化（文案已按模块集中，但没有接 `vue-i18n`）
- 自动更新
- 文档树的展开状态是会话内的，重启后收起

## 已知限制

- 自绘标题栏在 Windows 上拿不到系统的贴边布局（Snap Layouts）与双击最大化；最大化按钮可用。
- macOS 只做了标题栏占位，没有在 macOS 上实际渲染验证过。
- 文档里的外链会用系统浏览器打开（`https:` 开头）；其他协议忽略。

## 文档

- [GLOSSARY.md](GLOSSARY.md)：领域词汇（工作台、模块、设计变量、视图、优先级等）
- `docs/adr/`：想改回去之前先看的决定
  - [0001 无边框自绘标题栏](docs/adr/0001-custom-titlebar-windows-first.md)
  - [0002 三层 CSS 自定义属性外观](docs/adr/0002-css-variable-token-themes.md)
  - [0003 模块是功能分区加注册表](docs/adr/0003-module-registry.md)
  - [0004 数据只存在本机](docs/adr/0004-local-data-service.md)
  - [0005 全局状态用 Vue 内置响应式](docs/adr/0005-vue-builtin-state.md)
  - [0006 弹层与对话框用平台原生能力](docs/adr/0006-native-overlays.md)
  - [0007 持久化统一进 SQLite](docs/adr/0007-sqlite-persistence.md)
  - [0008 社群归档只增不删，分表存放，不进实体缓存](docs/adr/0008-community-archive.md)
  - [0009 IPC 边界只传纯数据](docs/adr/0009-ipc-plain-data.md)
  - [0010 一个命名空间一个服务类](docs/adr/0010-data-service-classes.md)
  - [0011 库句柄显式注入](docs/adr/0011-db-explicit-handle.md)
  - [0012 拆成 pnpm 工作区多包](docs/adr/0012-pnpm-workspace-packages.md)
