/** 演示数据：一棵文档树加一组标签；日期相对「今天」生成。 */
import type { Doc, Snapshot, Tag } from '@workbench/contracts/types'

function isoTime(offsetDays: number, hour = 10, minute = 20): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const tags: Tag[] = [
  { id: 'g1', name: '设计', color: 'violet' },
  { id: 'g2', name: '前端', color: 'blue' },
  { id: 'g3', name: '后端', color: 'teal' },
  { id: 'g4', name: '数据', color: 'amber' },
  { id: 'g5', name: '文档', color: 'slate' },
  { id: 'g6', name: '客户', color: 'red' },
  { id: 'g7', name: '内部', color: 'green' },
]

const docs: Doc[] = [
  {
    id: 'd1',
    title: '产品',
    parentId: null,
    kind: 'folder',
    content: '',
    tagIds: [],
    createdAt: isoTime(-60),
    updatedAt: isoTime(-2),
    order: 0,
  },
  {
    id: 'd2',
    title: '设计',
    parentId: null,
    kind: 'folder',
    content: '',
    tagIds: [],
    createdAt: isoTime(-55),
    updatedAt: isoTime(-5),
    order: 1,
  },
  {
    id: 'd3',
    title: '研发',
    parentId: null,
    kind: 'folder',
    content: '',
    tagIds: [],
    createdAt: isoTime(-50),
    updatedAt: isoTime(-3),
    order: 2,
  },
  {
    id: 'd4',
    title: '团队',
    parentId: null,
    kind: 'folder',
    content: '',
    tagIds: [],
    createdAt: isoTime(-45),
    updatedAt: isoTime(-1),
    order: 3,
  },
  {
    id: 'd5',
    title: '产品路线图',
    parentId: 'd1',
    kind: 'doc',
    tagIds: ['g1', 'g7'],
    createdAt: isoTime(-40),
    updatedAt: isoTime(-1, 17),
    order: 0,
    content: `# 2026 上半年产品路线图

路线图按季度拆分，每个季度只保留三件最重要的事。超出范围的需求先进需求池，等下一轮评审。

## Q1：把官网与门户的基础打牢

- 官网改版上线，首屏与产品页完成
- 客户门户 2.0 完成登录与权限
- 数据看板完成指标口径对齐

## Q2：让数据说话

- 数据看板第一版上线
- 导出报表覆盖财务与运营两类
- 帮助中心内容迁移完成

## 暂缓

移动端适配暂停到 Q3，原因见「3 月需求评审」。

## 评审节奏

| 会议 | 频率 | 参与人 |
| --- | --- | --- |
| 需求评审 | 每月第一周 | 产品、设计、研发 |
| 路线图复盘 | 每季度末 | 全员 |
`,
  },
  {
    id: 'd6',
    title: '需求池',
    parentId: 'd1',
    kind: 'doc',
    tagIds: ['g1'],
    createdAt: isoTime(-35),
    updatedAt: isoTime(-3, 10),
    order: 1,
    content: `# 需求池

还没有排进路线图的需求都放这里。每条写清楚来源和提出时间，评审时按价值与成本排序。

## 待评审

- 客户自助修改发票抬头
- 订单导出支持自定义字段
- 门户首页支持置顶公告

## 已排期

- 手机号验证码登录（客户门户 2.0）
- 首屏客户案例（官网改版）

## 已否决

- 门户内嵌即时通讯：维护成本高，现有工单系统已覆盖
`,
  },
  {
    id: 'd7',
    title: '评审记录',
    parentId: 'd1',
    kind: 'folder',
    content: '',
    tagIds: [],
    createdAt: isoTime(-30),
    updatedAt: isoTime(-12),
    order: 2,
  },
  {
    id: 'd8',
    title: '3 月需求评审',
    parentId: 'd7',
    kind: 'doc',
    tagIds: ['g1', 'g7'],
    createdAt: isoTime(-12),
    updatedAt: isoTime(-12, 16),
    order: 0,
    content: `# 3 月需求评审

参与人：林夏、周屿、沈知遥、陈默、许清禾

## 结论

1. 客户门户 2.0 优先级最高，登录与权限先做。
2. 移动端适配暂停。门户 2.0 没上线前，手势方案没有可验证的页面。
3. 数据看板先做指标口径，不做图表。

## 待办

- 陈默：本周内给出三个核心指标的定义
- 许清禾：整理客户回访里关于发票的反馈
`,
  },
  {
    id: 'd9',
    title: '官网改版评审',
    parentId: 'd7',
    kind: 'doc',
    tagIds: ['g1', 'g2'],
    createdAt: isoTime(-9),
    updatedAt: isoTime(-6, 15),
    order: 1,
    content: `# 官网改版评审

## 首屏

主张一句话讲清楚「帮谁解决什么问题」。两个入口：预约演示、查看案例。

## 导航

保留四项：产品、案例、文档、关于我们。旧站的「解决方案」并入产品页。

## 风险

- 客户案例授权还没全部拿到，首屏先留占位
- 旧站有 40 多个页面，301 规则要逐条核对
`,
  },
  {
    id: 'd10',
    title: '设计规范',
    parentId: 'd2',
    kind: 'doc',
    tagIds: ['g1'],
    createdAt: isoTime(-48),
    updatedAt: isoTime(-5, 13),
    order: 0,
    content: `# 设计规范

## 原则

1. 密集但不拥挤：信息密度优先，留白只用来分组。
2. 线条划分结构：能用一条细线分开的，不加阴影。
3. 强调色只给「当前」和「主操作」。

## 颜色

中性色带一点冷调，强调色默认青瓷。状态色只用红、琥珀、绿三种。

## 文字

正文 13px，辅助信息 12px。数字一律等宽，表格里的数字右对齐。

## 间距

以 4px 为基准。面板内边距 12px，列表行高 32px。
`,
  },
  {
    id: 'd11',
    title: '组件清单',
    parentId: 'd2',
    kind: 'doc',
    tagIds: ['g1', 'g2'],
    createdAt: isoTime(-30),
    updatedAt: isoTime(-8, 10),
    order: 1,
    content: `# 组件清单

| 组件 | 状态 | 说明 |
| --- | --- | --- |
| 按钮 | 已完成 | 主、次、幽灵、危险四种 |
| 输入框 | 已完成 | 带前缀图标与清除按钮 |
| 下拉菜单 | 已完成 | 键盘上下选择 |
| 对话框 | 已完成 | 模态，Esc 关闭 |
| 数据表格 | 进行中 | 排序、分组、行选择 |
| 看板 | 进行中 | 跨列拖拽 |
| 图表 | 计划中 | 折线、柱状、环形 |
`,
  },
  {
    id: 'd12',
    title: '接口约定',
    parentId: 'd3',
    kind: 'doc',
    tagIds: ['g3'],
    createdAt: isoTime(-28),
    updatedAt: isoTime(-3, 11),
    order: 0,
    content: `# 接口约定

## 通用

- 路径以 \`/api/v1\` 开头
- 时间统一用 ISO 8601，日期用 \`YYYY-MM-DD\`
- 分页参数：\`page\`、\`pageSize\`，最大 100

## 响应格式

\`\`\`json
{
  "data": { "id": "t_102", "title": "首页首屏文案定稿" },
  "error": null
}
\`\`\`

## 错误

| 状态码 | 含义 |
| --- | --- |
| 400 | 参数错误，\`error.message\` 说明原因 |
| 401 | 未登录或登录过期 |
| 429 | 触发限流，响应头带 \`Retry-After\` |
`,
  },
  {
    id: 'd13',
    title: '发布流程',
    parentId: 'd3',
    kind: 'doc',
    tagIds: ['g3', 'g7'],
    createdAt: isoTime(-26),
    updatedAt: isoTime(-10, 16),
    order: 1,
    content: `# 发布流程

1. 周二、周四下午两点发布，其余时间只发修复。
2. 发布前在预发环境跑一遍回归清单。
3. 先放 10% 流量，观察 30 分钟再全量。
4. 发布后当天值班的人负责盯错误日志。

## 回滚

发现影响核心流程的问题，直接回滚到上一个版本，不要在线上修。
`,
  },
  {
    id: 'd14',
    title: '周会纪要',
    parentId: 'd4',
    kind: 'doc',
    tagIds: ['g7'],
    createdAt: isoTime(-7),
    updatedAt: isoTime(-1, 11),
    order: 0,
    content: `# 周会纪要

## 本周完成

- 官网导航结构评审通过
- 客户门户登录方案定稿

## 下周计划

- 门户登录与权限进入联调
- 官网首屏文案定稿

## 风险

- 客户案例授权还差两家，可能影响首屏上线
`,
  },
  {
    id: 'd15',
    title: '新人手册',
    parentId: 'd4',
    kind: 'doc',
    tagIds: ['g5', 'g7'],
    createdAt: isoTime(-20),
    updatedAt: isoTime(-4, 14),
    order: 1,
    content: `# 新人手册

## 第一天

- 装好开发环境，跑通本地服务
- 读完「设计规范」和「接口约定」
- 找一个人带你过一遍产品

## 常用链接

- 需求池：所有待办需求
- 发布流程：什么时候可以发版
- 周会纪要：每周进展

## 提问

有问题直接问，不要自己卡半天。
`,
  },
]

export function createSeed(): Snapshot {
  return {
    documents: structuredClone(docs),
    tags: structuredClone(tags),
  }
}
