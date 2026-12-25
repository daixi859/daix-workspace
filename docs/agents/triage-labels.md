# Triage Labels（分类标签）

技能使用五个标准化的分类角色。本文件将这些角色映射到本仓库 issue tracker 中实际使用的标签字符串。

| 技能中的角色 | 本 tracker 中的标签 | 含义 |
| ------------ | ------------------- | ---- |
| `needs-triage`    | `待分类`       | 维护者需要评估该 issue |
| `needs-info`      | `待补充`       | 等待报告人提供更多信息 |
| `ready-for-agent` | `可交付智能体` | 已完全指定，可供 AFK agent 处理 |
| `ready-for-human` | `需要人工`     | 需要人类实现 |
| `wontfix`         | `不予处理`     | 不会被处理 |

当技能提到某个角色时（例如"应用 AFK-ready 分类标签"），请使用本表中对应的标签字符串。

左列是技能内部的引用名，**不要改名**；右列才是写进 ticket 文件的实际取值，
例如`.scratch/<feature>/issues/01-xxx.md` 顶部那行写成 `Status: 待分类`。

本仓库的 issue tracker 是本地 markdown（见 `issue-tracker.md`），
这些标签不会在 GitHub 上创建，只在 `.scratch/` 的文件里使用。
