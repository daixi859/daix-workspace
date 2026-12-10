/** 社群归档的读写：动态、评论、接口原始响应三张表（ADR 0008）。界面按需查询，不整份读进渲染进程。 */
import type { SQLOutputValue } from 'node:sqlite'
import type {
  Comment,
  CommentData,
  CommunityStats,
  Post,
  PostData,
  PostDetail,
  PostPage,
  PostQuery,
} from '@shared/types'
import { db, kvGet, kvSet } from '../db'
import type { RawComment } from './community-client'
import { bag, count, list, text } from './community-json'
import type { Raw } from './community-json'
import { COMMUNITY_LAST_PULL_KEY } from './community-schema'
import { toCommentData, toPostData } from './community-transform'

interface PostRow {
  id: string
  created_at: string
  data: string
}

interface CommentRow {
  id: number
  post_id: string
  created_at: string
  data: string
}

const MAX_PAGE_SIZE = 50
/** 卡片上最多预览几条评论。 */
const PREVIEW_LIMIT = 3

// 归档只增不删：同一动态再次取到就整行覆盖（ADR 0008）
const insertPost = db.prepare(`
  INSERT INTO community_posts (id, created_at, data, fetched_at) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    created_at = excluded.created_at, data = excluded.data, fetched_at = excluded.fetched_at
`)
const insertRaw = db.prepare(`
  INSERT INTO community_post_raw (post_id, raw) VALUES (?, ?)
  ON CONFLICT(post_id) DO UPDATE SET raw = excluded.raw
`)
const insertComment = db.prepare(`
  INSERT INTO community_comments (id, post_id, created_at, data) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    post_id = excluded.post_id, created_at = excluded.created_at, data = excluded.data
`)

function toPost(row: PostRow): Post {
  return { id: row.id, createdAt: row.created_at, data: JSON.parse(row.data) as PostData }
}

function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.post_id,
    createdAt: row.created_at,
    data: JSON.parse(row.data) as CommentData,
  }
}

function writeComment(
  id: unknown,
  postId: string,
  fallback: string,
  item: Raw,
  parent: number | null,
): number {
  const commentId = Number(id)
  if (!Number.isInteger(commentId)) return 0
  insertComment.run(
    commentId,
    postId,
    text(item.created_at) || fallback,
    JSON.stringify(toCommentData(item, parent)),
  )
  return 1
}

function scalar(sql: string, params: Record<string, string | number> = {}): number {
  const statement = db.prepare(sql)
  // node:sqlite 对语句里不存在的命名参数直接抛错：没有参数时不要传对象
  const row = (Object.keys(params).length ? statement.get(params) : statement.get()) as
    Record<string, SQLOutputValue> | undefined
  return Number(row?.n ?? 0)
}

/** 写入一页动态：连同接口原始响应与列表自带的评论预览，一个事务。 */
export function upsertPosts(posts: Raw[]): void {
  const stamp = new Date().toISOString()
  db.exec('BEGIN')
  try {
    for (const post of posts) {
      const id = text(post.id)
      if (!id) continue
      const createdAt = text(post.created_at)
      insertPost.run(id, createdAt, JSON.stringify(toPostData(post)), stamp)
      insertRaw.run(id, JSON.stringify(post))
      for (const item of list(bag(post.commentList).list))
        writeComment(item.id, id, createdAt, item, null)
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

/** 写入一批评论；fallback 是评论自己没带时间时用的发帖时间。返回写入条数。 */
export function upsertComments(postId: string, comments: RawComment[], fallback: string): number {
  let written = 0
  db.exec('BEGIN')
  try {
    for (const { item, parent } of comments)
      written += writeComment(item.id, postId, fallback, item, parent)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return written
}

/** 已存评论数少于动态自己的评论数时，说明评论还没取全。 */
export function needsComments(postId: string, commentCount: number): boolean {
  return (
    commentCount >
    scalar('SELECT COUNT(*) AS n FROM community_comments WHERE post_id = @id', { id: postId })
  )
}

export function stats(): CommunityStats {
  // 已存数每行数一次；近万条动态几十毫秒，够用
  const pending = scalar(`
    SELECT COUNT(*) AS n FROM community_posts
    WHERE json_extract(data, '$.commentCount') >
      (SELECT COUNT(*) FROM community_comments WHERE post_id = community_posts.id)
  `)
  // created_at 是「YYYY-MM-DD HH:mm:ss」，字典序即时间序
  const range = db
    .prepare('SELECT MIN(created_at) AS first, MAX(created_at) AS last FROM community_posts')
    .get() as { first: string | null; last: string | null }
  return {
    posts: scalar('SELECT COUNT(*) AS n FROM community_posts'),
    comments: scalar('SELECT COUNT(*) AS n FROM community_comments'),
    pendingComments: pending,
    lastPullAt: lastPullAt(),
    firstPostAt: range.first,
    lastPostAt: range.last,
  }
}

/** 上次拉取时间（ISO 字符串）；从没拉过为 null。 */
export function lastPullAt(): string | null {
  return kvGet(COMMUNITY_LAST_PULL_KEY)
}

export function setLastPullAt(iso: string): void {
  kvSet(COMMUNITY_LAST_PULL_KEY, iso)
}

/** 归档里最新一条动态的日期（YYYY-MM-DD）；从没拉过时用它作为快捷拉取的起点。 */
export function newestPostDay(): string | null {
  const row = db
    .prepare('SELECT created_at FROM community_posts ORDER BY created_at DESC LIMIT 1')
    .get() as PostRow | undefined
  return row ? row.created_at.slice(0, 10) : null
}

/** 分页查询动态；筛选条件都落在 data 的 JSON 上，由 SQLite 的 JSON 函数求值。 */
export function queryPosts(input: unknown): PostPage {
  const query = (input ?? {}) as Partial<PostQuery>
  const keyword = text(query.keyword).trim().slice(0, 100)
  const page = Math.max(1, Math.floor(count(query.page) || 1))
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(count(query.pageSize) || 20)))
  const scope = query.scope === 'author' || query.scope === 'content' ? query.scope : 'all'
  const attachment =
    query.attachment === 'yes' || query.attachment === 'no' ? query.attachment : 'any'
  const kind = query.kind === 'question' || query.kind === 'article' ? query.kind : 'all'

  const where: string[] = []
  const params: Record<string, string | number> = { limit: pageSize, offset: (page - 1) * pageSize }
  if (keyword) {
    params.kw = '%' + keyword.replace(/[\\%_]/g, (char) => '\\' + char) + '%'
    const like = (expr: string): string => expr + " LIKE @kw ESCAPE '\\'"
    const author = like("json_extract(data, '$.author.name')")
    const content = [
      "json_extract(data, '$.title')",
      "json_extract(data, '$.text')",
      "json_extract(data, '$.question.title')",
      "json_extract(data, '$.question.text')",
    ]
      .map(like)
      .join(' OR ')
    where.push(
      scope === 'author'
        ? author
        : scope === 'content'
          ? '(' + content + ')'
          : '(' + author + ' OR ' + content + ')',
    )
  }
  if (attachment === 'yes') where.push("json_array_length(json_extract(data, '$.files')) > 0")
  else if (attachment === 'no')
    where.push("COALESCE(json_array_length(json_extract(data, '$.files')), 0) = 0")
  if (kind !== 'all') {
    where.push("json_extract(data, '$.kind') = @kind")
    params.kind = kind
  }
  const filter = where.length ? ' WHERE ' + where.join(' AND ') : ''
  // 计数语句没有 limit/offset，只把 WHERE 里用到的参数递过去
  const countParams: Record<string, string | number> = {}
  if (keyword) countParams.kw = params.kw
  if (kind !== 'all') countParams.kind = kind
  const total = scalar('SELECT COUNT(*) AS n FROM community_posts' + filter, countParams)
  const rows = db
    .prepare(
      'SELECT id, created_at, data FROM community_posts' +
        filter +
        ' ORDER BY created_at DESC, id DESC LIMIT @limit OFFSET @offset',
    )
    .all(params) as unknown as PostRow[]
  const posts = rows.map(toPost)

  // 卡片预览：本页动态各自最新的几条评论
  const previews: PostPage['previews'] = {}
  if (rows.length) {
    const marks = rows.map(() => '?').join(',')
    const recent = db
      .prepare(
        `SELECT id, post_id, created_at, data FROM community_comments WHERE post_id IN (${marks})
         ORDER BY created_at DESC, id DESC`,
      )
      .all(...rows.map((row) => row.id)) as unknown as CommentRow[]
    for (const row of recent) {
      const bucket = previews[row.post_id] ?? (previews[row.post_id] = [])
      if (bucket.length < PREVIEW_LIMIT) bucket.push(toComment(row))
    }
  }
  return { total, page, pageSize, hasMore: page * pageSize < total, posts, previews }
}

export function postDetail(id: string): PostDetail | null {
  const row = db
    .prepare('SELECT id, created_at, data FROM community_posts WHERE id = ?')
    .get(id) as PostRow | undefined
  if (!row) return null
  const comments = db
    .prepare(
      'SELECT id, post_id, created_at, data FROM community_comments WHERE post_id = ? ORDER BY created_at ASC, id ASC',
    )
    .all(id) as unknown as CommentRow[]
  return { post: toPost(row), comments: comments.map(toComment) }
}
