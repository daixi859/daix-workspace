# 2D 游戏开发模块

把《2D Game Development: From Zero to Hero》的中文全译读成一本可以顺着读的书：左侧全书的译文目录，中间阅读页，右侧本篇目录；公式、插图与代码清单都留在正文里。另带 28 个可以直接动手玩的交互实验（React + Canvas），译文页与实验页互相跳转。

## 内容从哪来

正文、插图与交互实验都来自单独的译本仓库 `2dgd-study`，同步时整份拷进本包，应用运行时不读外部目录：

```bash
# 译文、插图与分部
pnpm --filter @workbench/module-2dgd sync D:/workspace/mycode/2dgd-study/book
# 28 个交互实验（React/Canvas 章节、core 与 UI）
pnpm --filter @workbench/module-2dgd sync:demos D:/workspace/mycode/2dgd-study
```

`scripts/sync-content.mjs` 复制 `chapters/`、`images/`、`index.md`，生成 `book/registry.ts`、`book/images.ts` 与 `content/manifest.json`，并校验 slug 唯一、分部存在、站内链接不悬空。

`scripts/sync-demos.mjs` 复制 `src/chapters`、`src/core` 与三个共享 UI 组件，生成 `demos/registry.ts`、`demos/manifest.json`；`src/style.css` 转成影子 DOM 用的 `demos/study.css`（`:root` → `:host`、`body` → `.demo-root`），并按原书章节路径给每个实验映射到译文页。它还会在副本里给 `core/input.ts` 加键盘守卫：焦点在工作台侧栏或表单控件上时，实验不抢方向键和空格。

`sync-content` 复制完插图后会调用 `scripts/compress-images.mjs`：

- PNG 先试调色板量化（sharp，quality 82），再试 WebP（quality 82），取更小的；
- 超过 100 KB 的 SVG 先用 SVGO（路径精度 2 位），再栅格化成 2× 宽（最多 1600px）的 WebP，取更小的；小 SVG 保留矢量；
- JPG 用 mozjpeg（quality 82）。

转成 WebP 的图片会同时改写 Markdown 里的路径（`*.png` / `*.svg` → `*.webp`），再生成 `images.ts`。只压缩本包副本，源仓库的图保持原样，每次同步重新从原图压，不会累积多次有损压缩；临时跳过压缩可设 `BOOK_SKIP_IMAGE_COMPRESSION=1`。

最近一次压缩（492 张，41 张转 WebP）：

| 类型 | 文件 | 压缩前 | 压缩后 | 节省 |
| --- | ---: | ---: | ---: | ---: |
| SVG | 376 | 18.83 MB | 3.66 MB | 80.5% |
| PNG | 114 | 12.46 MB | 2.49 MB | 80.0% |
| JPG | 2 | 1.27 MB | 0.47 MB | 62.9% |
| 合计 | 492 | 32.55 MB | 6.62 MB | 79.7% |

`compress-images` 也可以单独运行：`pnpm --filter @workbench/module-2dgd compress-images`。

改译文或实验请改 `2dgd-study`，再跑同步；不要直接改 `content/` 与 `demos/` 下的生成物，下次同步会被覆盖。

## 结构

```
src/renderer/
├─ index.ts / manifest.ts   模块清单（id: 2dgd，路由 /2dgd/:slug? 与 /2dgd/lab/:slug?）
├─ views/
│  ├─ GameDevView.vue       左栏 + 阅读页 + 检查器，站内链接与外链的点击处理
│  └─ LabView.vue           交互实验页：实验侧栏、React 章节、上一个 / 下一个
├─ components/
│  ├─ BookSidebar.vue       全文搜索、分部折叠、页面行、交互实验入口
│  ├─ BookArticle.vue       页眉、正文、配套实验、上一篇 / 下一篇
│  ├─ BookToc.vue           本篇目录（2、3 级标题）
│  ├─ LabSidebar.vue        28 个实验的顺序列表
│  ├─ ReactDemo.vue         React 影子 DOM 桥（study.css 隔离在影子根里）
│  └─ DemoPage.tsx          实验页眉 + 章节 Body（React）
├─ book/
│  ├─ model.ts              纯规则：查找、邻页、搜索、分部收拢、原文链接
│  ├─ markdown.ts           markdown-it + KaTeX；把 #/book/… 改写成 #/2dgd/…
│  ├─ registry.ts           生成文件，勿手改
│  ├─ images.ts             生成文件，勿手改
│  └─ content/              译文与插图（生成目录）
├─ demos/                   整个目录由 sync:demos 生成，勿手改
│  ├─ chapters/             28 个实验章节（同步副本）
│  ├─ core/                 实验共用的纯 TS 模块（同步副本）
│  ├─ ui/                   Button / Range / CodeBlock / QuizCard（同步副本）
│  ├─ registry.ts           实验注册表（生成文件）
│  ├─ manifest.json         同步清单，供测试使用
│  └─ study.css             作用域化的整页样式（生成文件）
└─ book.css                 组件变量 + KaTeX 样式入口
```

渲染层不依赖 electron，也没有 host 入口与数据服务：这是一份只读内容，不写本机数据库。

## 测试

```bash
pnpm --filter @workbench/module-2dgd test
```

- `test/model.test.ts`：邻页、位置、搜索、分部收拢、原文链接；
- `test/content.test.ts`：153 页 / 10 个分部 / 492 张插图、每页一个一级标题、无本地路径、站内链接与图片都真实存在；
- `test/demos.test.ts`：28 个实验的编号与 slug、实验→译文的映射、章节副本不引用 study 路由、影子样式与键盘守卫已生成。

## 出处与许可

译文基于 [2DGD_F0TH/2DGD_F0TH](https://github.com/2DGD-F0TH/2DGD_F0TH)（《2D Game Development: From Zero to Hero》），原书与译文均按 **CC BY-NC-SA 4.0** 收录。代码清单按原书 JavaScript 版原样保留，包含原书已有的伪代码写法与勘误；需要可运行的实现，就看模块里的交互实验。交互实验源码来自 `2dgd-study`（作者戴曦），与原书同样按 **CC BY-NC-SA 4.0** 收录，每章文件头保留了原始许可声明。
