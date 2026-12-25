# 领域文档

工程技能在探索代码库时应当如何消费本仓库的领域文档。

## 在探索之前，阅读这些文件

- **仓库根目录下的 `GLOSSARY.md`**，或者
- **仓库根目录下的 `GLOSSARY-MAP.md`**（如果存在）——它指向每个上下文的 `GLOSSARY.md`。阅读与当前主题相关的每一个。
- **`docs/adr/`**——阅读与你即将工作的区域相关的 ADR。在多上下文仓库中，同时检查 `src/<context>/docs/adr/` 中上下文范围内的决策。

如果这些文件不存在，**静默继续**。不要标记它们的缺失，也不要建议提前创建它们。`/domain-modeling` 技能（通过 `/grill-with-docs` 和 `/improve-codebase-architecture` 访问）会在术语或决策实际需要解决时延迟创建它们。

## 本仓库的判断：单上下文

本仓库是**单上下文**，尽管它有 `pnpm-workspace.yaml` 与 `packages/`。

`packages/contracts`（共用的类型与纯函数）与 `packages/host`（主进程平台底层）是**技术分层**，
不是独立的领域上下文；后续拆分出的 `packages/module-*` 也一样——模块共享同一套领域词汇，
`GLOSSARY.md` 里「模块」「外壳」「数据服务」各只有一条定义。所以：

- 领域词汇只有根目录一份 `GLOSSARY.md`。
- 决策只有 `docs/adr/` 一处，不建 `packages/*/docs/adr/`。
- 不要因为看到多个 `package.json` 就建 `GLOSSARY-MAP.md`；只有当某个包开始拥有
  与主领域冲突的**独立词汇**时才考虑多上下文，那时先改这份文件。

当前 ADR 编号到 0012（pnpm 工作区多包），拆包三个阶段均已完成：`contracts`、`host`、`shell`、
`module-docs`、`module-crm`、`module-services`、`module-community` 七个包，模块之间零依赖。

## 文件结构

单上下文仓库：

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-custom-titlebar-windows-first.md
│   └── ...
└── src/
```

## 使用术语表的词汇

当你的输出命名了一个领域概念时（在 issue 标题、重构提案、假设或测试名称中），请使用 `GLOSSARY.md` 中定义的术语。不要偏离术语表明确排除的同义词。

如果你需要的概念尚未出现在术语表中，那是一个信号——要么你正在发明项目不使用的语言（重新考虑），要么存在真正的空白（将其记录给 `/domain-modeling`）。

## 标记 ADR 冲突

如果你的输出与现有 ADR 相矛盾，请明确提出来，而不是静默覆盖：

> _与 ADR-0007（event-sourced orders）矛盾——但值得重新讨论，因为……_
