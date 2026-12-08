# Daix Workspace

只支持桌面的模块化工作台：一个外壳加五个模块（概览、任务、文档、项目、设置），外观完全由 CSS 自定义属性驱动。

![概览](docs/screenshots/01-overview-dark.png)

| 任务列表                                        | 任务看板                                         |
| ----------------------------------------------- | ------------------------------------------------ |
| ![任务列表](docs/screenshots/02-tasks-list.png) | ![任务看板](docs/screenshots/03-tasks-board.png) |

| 文档                                  | 外观设置                                             |
| ------------------------------------- | ---------------------------------------------------- |
| ![文档](docs/screenshots/04-docs.png) | ![外观](docs/screenshots/06-settings-appearance.png) |

## 技术栈

| 项                         | 版本            | 说明                               |
| -------------------------- | --------------- | ---------------------------------- |
| Electron                   | 45.6.1          | Chromium 156 / Node 24             |
| Vue                        | 3.5.47          | 3.6 仍是 RC，不上                  |
| TypeScript                 | 6.0.3           | 见下方「为什么不是 TS 7」          |
| Vite                       | 8.4.2           | Rolldown + Oxc                     |
| electron-vite              | 6.0.0           | 主进程 / 预加载 / 渲染进程一套配置 |
| vue-router                 | 5.6.1           | 哈希路由                           |
| markdown-it                | 15.0.3          | 文档预览                           |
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
```

检查：

```bash
pnpm typecheck   # vue-tsc + tsc
pnpm lint        # oxlint
pnpm format      # prettier
pnpm smoke       # 驱动真实窗口做一次功能冒烟（新建任务、切主题、禁用模块、重启后仍在）
```

### 环境相关的三件事

1. **`ELECTRON_RUN_AS_NODE=1`**：这台机器的终端里带着这个变量，Electron 会以纯 Node 运行、窗口起不来。`pnpm dev` 走的是 `scripts/dev.mjs`，会在启动前清掉它。自己写启动脚本时注意同样处理。
2. **`.npmrc` 指向 npmmirror**：从这台机器直连 registry.npmjs.org 下载大包只有 100 KB/s 上下，pnpm 会超时失败（rolldown 原生包、oxlint 二进制都卡在这里）。项目里的 `.npmrc` 换成了阿里云镜像；`pnpm-lock.yaml` 里只有 integrity 哈希、没有镜像地址，所以换回官方源也能装。不想要镜像时删掉这个文件即可。
3. **`pnpm-workspace.yaml`**：pnpm 11 把设置从 package.json 挪到了这里。里面放了 `onlyBuiltDependencies: [electron]`（否则 Electron 的安装脚本不跑，拿不到运行时二进制）和两条 `minimumReleaseAgeExclude`（vite 8.4.2 与 @lucide/vue 1.89.0 发布不足一天，撞上 pnpm 的最小发布时长策略；pnpm 首次安装时自动写入）。

### 为什么不是 TS 7

`typescript@7.0.2` 是 Go 重写版，npm 包里只有 `tsc` 二进制，没有 `lib/typescript.js`，而 `vue-tsc` 依赖的 `@volar/typescript` 明确要求 `typescript <7`。用 TS 7 就失去单文件组件（SFC）的类型检查。这里锁 `6.0.3`（最后一个 JS 版），等 Volar 4 发布后再升。

## 目录结构

```
src/
├─ main/            主进程：窗口、设置、mock 数据、IPC
│  ├─ index.ts      应用生命周期
│  ├─ window.ts     无边框窗口、系统主题同步
│  ├─ settings.ts   外观与模块管理的持久化
│  ├─ store.ts      mock 数据的读写与持久化
│  ├─ seed.ts       演示数据（日期相对今天生成）
│  └─ ipc.ts        所有 IPC handler
├─ preload/         contextBridge：一条消息一个方法
├─ shared/          主进程、预加载、渲染进程共用的类型与通道名
└─ renderer/
   ├─ styles/       设计变量（primitive → semantic → component）与基础样式
   ├─ shell/        外壳：标题栏、导航栏、侧边栏、检查器、状态栏、命令面板、注册表
   ├─ ui/           手写的界面组件（菜单与弹层用平台原生能力）
   ├─ data/         数据服务、实体缓存、派生选择器
   ├─ modules/      五个模块，每个模块有自己的 manifest
   └─ lib/          日期、快捷键、文本等小工具
```

## 设计变量

三层，用 `@layer` 固定覆盖顺序：`tokens.primitive`（色板与尺度）→ `tokens.semantic`（按用途命名，亮暗用 `light-dark()` 同时给出两个值）→ `tokens.component`（按钮、输入框、菜单等组件变量）。

- **主题**：`<meta name="color-scheme">` 由脚本切换，CSS 用 `:root:has(> head > meta[name='color-scheme'][content='dark'])` 映射成 `color-scheme`，因此 `light-dark()` 会自动给出另一套值。默认暗色，可跟随系统。
- **强调色**：青瓷（默认）、琥珀、珊瑚、堇紫、钴蓝。只影响选中、主操作、焦点环、进度四处。
- **密度 / 圆角 / 字号**：密度三档、圆角四档都是离散整数像素；字号四档只改文字，不改布局。
- **1 个设备像素**：`--hairline: calc(1px / var(--dpr))`，`--dpr` 由脚本按 `devicePixelRatio` 写回，125% / 150% 缩放下边框不发虚。

新增主题色只需要：在 `palette.css` 加一组台阶，在 `accent.css` 加一个 `[data-accent]` 块，并把选项加进 `shared/appearance.ts`。

## 模块机制

每个模块是一个目录，导出 `ModuleManifest`：

```ts
{
  id, title, icon, locked?,
  sidebar?,             // 模块侧边栏组件
  inspector?, inspectorTitle?, hasInspector?,
  status?,              // 状态栏条目
  commands,             // 命令面板里的命令
  shortcuts?,           // 模块内的快捷键
  reveal?,              // 从命令面板或别的模块打开某个实体
  routes,               // 路由
}
```

`src/renderer/modules/index.ts` 是唯一的收集处，`shell/registry.ts` 据此生成导航栏、路由与命令。模块之间不互相引用：模块需要的跨模块数据都从共享的实体缓存读（见 `data/entities.ts`），改数都走数据服务。

设置的「模块」页可以启用 / 禁用、调整顺序。被禁用的模块会从导航栏、命令面板和路由里一起消失，数据保留；概览与设置固定不可动。

## 数据流

```
模块 ──读──▶ 实体缓存（渲染进程，ref + computed）
  └──写──▶ 数据服务（window.workbench.tasks.update 等）
             └─ IPC ─▶ 主进程 mock store ─▶ userData/mock-data.json
                        （返回更新后的实体）──▶ 实体缓存换掉那一条
```

项目进度、概览指标、逾期数量都是 `computed` 从实体缓存实时算，不单独存一份。外观与模块设置存在 `userData/settings.json`；任务、文档等演示数据存在 `userData/mock-data.json`，重启后仍在，可以在「设置 → 关于 → 恢复演示数据」里重置。

## 键盘

| 快捷键       | 动作                                 |
| ------------ | ------------------------------------ |
| `Ctrl/⌘ K`   | 命令面板                             |
| `Ctrl/⌘ B`   | 展开 / 收起模块侧边栏                |
| `Ctrl/⌘ \\`  | 展开 / 收起检查器                    |
| `Ctrl/⌘ ,`   | 打开外观设置                         |
| `Ctrl/⌘ 1…5` | 按顺序切换模块                       |
| `Ctrl/⌘ N`   | 在当前模块新建（任务 / 文档 / 项目） |

菜单：`↑` `↓` `Home` `End` 移动，`Enter` 执行，`Esc` 关闭并把焦点还给触发按钮；`Tab` 直接离开菜单。

## 这一版没做的

- 打包与签名（electron-builder 未配置）
- 保存自定义视图（数据结构已经预留，界面只做了内置视图）
- 看板列内的手动排序与列表行拖拽
- 通知中心与提醒
- 国际化（文案已按模块集中，但没有接 `vue-i18n`）
- 自动更新
- 数据层换成 SQLite（接口边界已经固定，换的时候外壳和模块不用改）

## 已知限制

- 自绘标题栏在 Windows 上拿不到系统的贴边布局（Snap Layouts）与双击最大化；最大化按钮可用。
- macOS 只做了标题栏与快捷键占位，没有在 macOS 上实际渲染验证过。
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
