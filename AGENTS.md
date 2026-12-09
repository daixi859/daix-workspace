# AGENTS.md

命令、目录结构、模块机制与数据流见 [README.md](README.md)；这里只写流程纪律。

## 术语

写界面文案、命名标识符、写注释前，先查 [GLOSSARY.md](GLOSSARY.md)：概念一律用它的授权词（外壳、导航栏、模块清单、数据服务……），每条下的 _Avoid_ 列表是禁用词。

## 决定

`docs/adr/` 是已定之事（README「文档」一节有索引）。改动落在这些范围——标题栏、外观三层变量、模块注册表、本地数据服务、内置响应式、原生弹层——先读对应编号的 ADR；要推翻，先改 ADR 再改代码。

## 交付一条改动

`pnpm typecheck` 与 `pnpm lint` 通过即完成；改了窗口、命令面板或外观，另跑 `pnpm smoke`，并用 `pnpm shot` 刷新 `docs/screenshots/`。

## 纪律

- 跨模块数据从实体缓存（`src/renderer/data/entities.ts`）读，改数一律走数据服务；模块之间保持零 import（ADR 0003、0004）。
- 新增颜色、尺寸、圆角先进 `src/renderer/styles/tokens/` 对应层的设计变量，组件只引用变量（ADR 0002）。
