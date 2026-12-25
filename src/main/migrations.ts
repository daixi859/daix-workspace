/**
 * 迁移清单：序号是「什么时候加的表」这个历史事实，只有这一份。
 * DDL 内容各归其包——documents/tags 属于文档模块，社群归档属于社群模块（ADR 0012）。
 */
import type { Migration } from '@workbench/host/db'
import { COMMUNITY_DDL } from '@workbench/module-community/host'
import { DOCS_DDL } from '@workbench/module-docs/host'

/** app_kv 是外壳自己的应用级键值表，不属于任何模块。 */
const APP_KV_DDL = 'CREATE TABLE app_kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);'

export const MIGRATIONS: readonly Migration[] = [
  {
    // 序号仍是 1：这三张表是同一批建出来的，拆开写只是让 DDL 各归其包
    version: 1,
    sql: DOCS_DDL + APP_KV_DDL,
  },
  {
    // 社群归档：动态、评论、接口原始响应（ADR 0008）
    version: 2,
    sql: COMMUNITY_DDL,
  },
]
