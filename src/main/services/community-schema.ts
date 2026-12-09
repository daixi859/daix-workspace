/**
 * 社群归档的表结构：动态、评论、接口原始响应各一张表（ADR 0008）。
 * 纯数据，不依赖 Electron；启动迁移与一次性迁入脚本用的是同一份语句。
 */
export const COMMUNITY_DDL = `
  CREATE TABLE IF NOT EXISTS community_posts (
    id          TEXT PRIMARY KEY,
    created_at  TEXT NOT NULL,
    data        TEXT NOT NULL,
    fetched_at  TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_community_posts_created
    ON community_posts(created_at DESC, id DESC);
  CREATE TABLE IF NOT EXISTS community_comments (
    id          INTEGER PRIMARY KEY,
    post_id     TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    data        TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_community_comments_post ON community_comments(post_id);
  CREATE TABLE IF NOT EXISTS community_post_raw (
    post_id     TEXT PRIMARY KEY,
    raw         TEXT NOT NULL
  );
`

/** app_kv 键：上次拉取时间（ISO 字符串）。 */
export const COMMUNITY_LAST_PULL_KEY = 'community.lastPullAt'
