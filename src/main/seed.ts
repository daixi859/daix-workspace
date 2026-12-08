/** 演示数据：日期全部相对「今天」生成，保证「本周到期」「已逾期」始终有意义。 */
import type {
  Doc,
  Member,
  Project,
  ProjectView,
  Snapshot,
  Tag,
  Task,
  TaskView,
} from '@shared/types'

function isoDay(offset: number): string {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + offset)
  return d.toISOString().slice(0, 10)
}

function isoTime(offsetDays: number, hour = 10, minute = 20): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const members: Member[] = [
  { id: 'm1', name: '林夏', role: '产品设计', color: 1, isMe: true },
  { id: 'm2', name: '周屿', role: '前端开发', color: 2, isMe: false },
  { id: 'm3', name: '沈知遥', role: '后端开发', color: 3, isMe: false },
  { id: 'm4', name: '陈默', role: '数据分析', color: 4, isMe: false },
  { id: 'm5', name: '许清禾', role: '内容运营', color: 5, isMe: false },
]

const tags: Tag[] = [
  { id: 'g1', name: '设计', color: 'violet' },
  { id: 'g2', name: '前端', color: 'blue' },
  { id: 'g3', name: '后端', color: 'teal' },
  { id: 'g4', name: '数据', color: 'amber' },
  { id: 'g5', name: '文档', color: 'slate' },
  { id: 'g6', name: '客户', color: 'red' },
  { id: 'g7', name: '内部', color: 'green' },
]

const projects: Project[] = [
  {
    id: 'p1',
    key: 'P-01',
    name: '官网改版',
    description: '重做首页与产品页，把「客户案例」放到首屏，替换旧站全部静态页面。',
    status: 'active',
    priority: 'high',
    ownerId: 'm2',
    tagIds: ['g1', 'g2', 'g6'],
    startDate: isoDay(-38),
    dueDate: isoDay(18),
    createdAt: isoTime(-40),
    updatedAt: isoTime(-1, 16),
  },
  {
    id: 'p2',
    key: 'P-02',
    name: '客户门户 2.0',
    description: '登录方式改为手机号验证码，重做权限模型，订单与发票合并到同一套列表。',
    status: 'active',
    priority: 'urgent',
    ownerId: 'm3',
    tagIds: ['g3', 'g6'],
    startDate: isoDay(-20),
    dueDate: isoDay(34),
    createdAt: isoTime(-22),
    updatedAt: isoTime(0, 9),
  },
  {
    id: 'p3',
    key: 'P-03',
    name: '数据看板',
    description: '把散落在各张表里的运营指标收进一个看板，先统一口径，再做可视化。',
    status: 'planning',
    priority: 'medium',
    ownerId: 'm4',
    tagIds: ['g4'],
    startDate: isoDay(7),
    dueDate: isoDay(60),
    createdAt: isoTime(-14),
    updatedAt: isoTime(-3, 14),
  },
  {
    id: 'p4',
    key: 'P-04',
    name: '移动端适配',
    description: '把手势导航和 Safari 兼容性补齐。等门户 2.0 上线后再启动。',
    status: 'paused',
    priority: 'medium',
    ownerId: 'm2',
    tagIds: ['g2'],
    startDate: isoDay(-60),
    dueDate: isoDay(45),
    createdAt: isoTime(-62),
    updatedAt: isoTime(-18, 11),
  },
  {
    id: 'p5',
    key: 'P-05',
    name: '内部知识库',
    description: '把散在聊天记录里的流程、约定和手册收进一个可搜索的文档树。',
    status: 'active',
    priority: 'low',
    ownerId: 'm5',
    tagIds: ['g5', 'g7'],
    startDate: isoDay(-12),
    dueDate: isoDay(25),
    createdAt: isoTime(-13),
    updatedAt: isoTime(-2, 17),
  },
  {
    id: 'p6',
    key: 'P-06',
    name: '年度预算',
    description: '汇总各组预算并完成复盘材料。',
    status: 'done',
    priority: 'low',
    ownerId: 'm1',
    tagIds: ['g7'],
    startDate: isoDay(-90),
    dueDate: isoDay(-15),
    createdAt: isoTime(-92),
    updatedAt: isoTime(-15, 18),
  },
]

type TaskSeed = [
  title: string,
  status: Task['status'],
  priority: Task['priority'],
  assignee: string | null,
  project: string | null,
  tagIds: string[],
  due: number | null,
  description: string,
]

const taskSeeds: TaskSeed[] = [
  [
    '首页首屏文案定稿',
    'doing',
    'high',
    'm1',
    'p1',
    ['g1', 'g6'],
    2,
    '首屏只留一句话主张和两个入口。案例数字等客户确认后再补。',
  ],
  ['导航结构评审', 'done', 'high', 'm1', 'p1', ['g1'], -6, ''],
  ['产品页响应式布局', 'doing', 'medium', 'm2', 'p1', ['g2'], 5, '1280 以下把特性列表改成单列。'],
  ['图片资源压缩与懒加载', 'todo', 'medium', 'm2', 'p1', ['g2'], 9, ''],
  ['SEO 迁移清单', 'todo', 'low', 'm5', 'p1', ['g5'], 14, '逐条记录旧站 URL 与新地址。'],
  ['旧站 301 跳转规则', 'todo', 'medium', 'm3', 'p1', ['g3'], 12, ''],
  ['客户案例素材收集', 'todo', 'high', 'm5', 'p1', ['g6', 'g1'], -2, '还差两家客户的授权确认。'],
  [
    '客户登录改为手机号验证码',
    'doing',
    'urgent',
    'm3',
    'p2',
    ['g3', 'g6'],
    1,
    '验证码有效期 5 分钟，同一手机号 60 秒内只能发一次。',
  ],
  ['权限模型梳理', 'doing', 'high', 'm3', 'p2', ['g3'], 4, '角色：管理员、财务、客服、只读。'],
  ['订单列表接口联调', 'todo', 'high', 'm2', 'p2', ['g2', 'g3'], 6, ''],
  ['发票抬头校验', 'todo', 'medium', 'm3', 'p2', ['g3'], 10, ''],
  ['退款流程文案', 'todo', 'medium', 'm5', 'p2', ['g6'], -1, '和客服确认退款到账时间怎么写。'],
  ['消息通知中心原型', 'todo', 'medium', 'm1', 'p2', ['g1'], 8, ''],
  ['门户首页加载性能排查', 'doing', 'high', 'm2', 'p2', ['g2'], 3, '首屏超过 2 秒，需要拆包。'],
  ['指标口径对齐', 'todo', 'high', 'm4', 'p3', ['g4'], 7, '活跃客户、留存、客单价三个指标先定。'],
  ['埋点方案评审', 'todo', 'medium', 'm4', 'p3', ['g4'], 11, ''],
  ['数据源确认', 'done', 'medium', 'm4', 'p3', ['g4'], -9, ''],
  ['导出报表字段确认', 'todo', 'low', 'm5', 'p3', ['g4', 'g5'], 18, ''],
  ['导航手势方案', 'todo', 'medium', 'm1', 'p4', ['g1', 'g2'], null, ''],
  ['Safari 兼容性回归', 'todo', 'low', 'm2', 'p4', ['g2'], 20, ''],
  [
    '知识库目录结构',
    'doing',
    'medium',
    'm5',
    'p5',
    ['g5', 'g7'],
    6,
    '按产品、设计、研发、团队四类分。',
  ],
  ['新人入职手册', 'todo', 'low', 'm5', 'p5', ['g5', 'g7'], 15, ''],
  ['帮助中心内容迁移', 'todo', 'medium', 'm5', 'p5', ['g5'], 21, ''],
  ['文档站搜索', 'todo', 'low', 'm3', 'p5', ['g3', 'g5'], null, ''],
  ['预算表汇总', 'done', 'medium', 'm1', 'p6', ['g7'], -20, ''],
  ['季度复盘材料', 'done', 'low', 'm1', 'p6', ['g7'], -15, ''],
  ['周报模板', 'todo', 'low', 'm1', null, ['g7'], 4, '三段：本周完成、下周计划、风险。'],
  ['设计走查', 'todo', 'medium', 'm1', null, ['g1'], 0, '对照设计规范检查门户 2.0 的第一版界面。'],
  ['图标库整理', 'todo', 'low', 'm1', null, ['g1'], 13, ''],
  ['灰度发布方案', 'todo', 'high', 'm3', null, ['g3'], 9, ''],
  ['接口限流策略', 'todo', 'medium', 'm3', null, ['g3'], 16, ''],
  [
    '数据库索引优化',
    'doing',
    'medium',
    'm3',
    null,
    ['g3', 'g4'],
    5,
    '订单表按客户与时间建联合索引。',
  ],
  ['客服工单分类', 'todo', 'low', 'm5', null, ['g6'], 17, ''],
  ['登录页视觉稿', 'done', 'medium', 'm1', null, ['g1'], -4, ''],
  ['搜索结果排序规则', 'todo', 'medium', 'm4', null, ['g4'], 10, ''],
  ['3 月需求评审', 'done', 'high', 'm1', null, ['g7'], -12, ''],
  ['接口文档补全', 'doing', 'low', 'm3', null, ['g3', 'g5'], 7, ''],
  ['客户回访记录整理', 'todo', 'low', 'm5', null, ['g6'], 2, ''],
  ['季度目标复盘', 'done', 'medium', 'm4', null, ['g4', 'g7'], -8, ''],
  ['设计评审：门户首页', 'done', 'high', 'm1', 'p2', ['g1'], -2, ''],
]

const tasks: Task[] = taskSeeds.map((seed, index) => {
  const [title, status, priority, assigneeId, projectId, tagIds, due, description] = seed
  const createdAt = isoTime(-Math.max(2, 40 - index), 9 + (index % 8))
  const updatedAt =
    status === 'done'
      ? isoTime(due ?? -1, 15 + (index % 5))
      : isoTime(-(index % 6), 11 + (index % 7))
  return {
    id: `t${index + 1}`,
    key: `T-${101 + index}`,
    title,
    description,
    status,
    priority,
    assigneeId,
    projectId,
    tagIds,
    dueDate: due === null ? null : isoDay(due),
    createdAt,
    updatedAt,
    completedAt: status === 'done' ? updatedAt : null,
    order: index,
  }
})

const docs: Doc[] = [
  {
    id: 'd1',
    title: '产品',
    parentId: null,
    kind: 'folder',
    content: '',
    authorId: 'm1',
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
    authorId: 'm1',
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
    authorId: 'm3',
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
    authorId: 'm5',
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
    authorId: 'm1',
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
    authorId: 'm1',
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
    authorId: 'm1',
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
    authorId: 'm1',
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
    authorId: 'm2',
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
    authorId: 'm1',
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
    authorId: 'm1',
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
    authorId: 'm3',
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
    authorId: 'm3',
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
    authorId: 'm5',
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
    authorId: 'm5',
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

const taskViews: TaskView[] = [
  {
    id: 'tv-all',
    name: '全部任务',
    builtIn: true,
    scope: 'all',
    statuses: [],
    due: null,
    order: 0,
  },
  {
    id: 'tv-mine',
    name: '我负责的',
    builtIn: true,
    scope: 'mine',
    statuses: ['todo', 'doing'],
    due: null,
    order: 1,
  },
  {
    id: 'tv-week',
    name: '本周到期',
    builtIn: true,
    scope: 'all',
    statuses: ['todo', 'doing'],
    due: 'week',
    order: 2,
  },
  {
    id: 'tv-overdue',
    name: '已逾期',
    builtIn: true,
    scope: 'all',
    statuses: ['todo', 'doing'],
    due: 'overdue',
    order: 3,
  },
  {
    id: 'tv-done',
    name: '已完成',
    builtIn: true,
    scope: 'all',
    statuses: ['done'],
    due: null,
    order: 4,
  },
]

const projectViews: ProjectView[] = [
  { id: 'pv-all', name: '全部项目', builtIn: true, scope: 'all', statuses: [], order: 0 },
  { id: 'pv-mine', name: '我负责的', builtIn: true, scope: 'mine', statuses: [], order: 1 },
  { id: 'pv-active', name: '进行中', builtIn: true, scope: 'all', statuses: ['active'], order: 2 },
  {
    id: 'pv-planning',
    name: '规划中',
    builtIn: true,
    scope: 'all',
    statuses: ['planning'],
    order: 3,
  },
  { id: 'pv-paused', name: '已暂停', builtIn: true, scope: 'all', statuses: ['paused'], order: 4 },
  { id: 'pv-done', name: '已完成', builtIn: true, scope: 'all', statuses: ['done'], order: 5 },
]

export function createSeed(): Snapshot {
  return {
    tasks: structuredClone(tasks),
    projects: structuredClone(projects),
    documents: structuredClone(docs),
    members: structuredClone(members),
    tags: structuredClone(tags),
    taskViews: structuredClone(taskViews),
    projectViews: structuredClone(projectViews),
  }
}
