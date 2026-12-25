/** 社群归档：接口解析、存储与拉取。一个域一个类，公共方法即 IPC 面。 */
import type {
  Comment,
  CommentData,
  CommunityConfigInfo,
  CommunityConfigInput,
  CommunityStats,
  OpResult,
  PdfPreviewInput,
  Post,
  PostAuthor,
  PostData,
  PostDetail,
  PostKind,
  PostPage,
  PostQuery,
  PullMode,
  PullRequest,
  PullState,
} from '@workbench/contracts/types'
import type { WorkbenchDb } from '@workbench/host/db'
import { bag, count, countOrNull, flag, list, numValue, text, textValue } from '@workbench/host/json'
import type { Raw } from '@workbench/host/json'
import { get as httpsGet } from 'node:https'
import type { SQLOutputValue, StatementSync } from 'node:sqlite'
import { COMMUNITY_LAST_PULL_KEY } from './community-schema.ts'
import { createPullState } from '@workbench/contracts/types'
import type { Emit } from '@workbench/host/emit'
import { IpcError, opResult } from '@workbench/host/result'
import { todayIso, toIsoDay } from '@workbench/contracts/date'

/**
 * 需要 electron 的能力由组合根注入，本包不 import electron（ADR 0012、0011）。
 * 加密用 safeStorage，PDF 预览要开独立窗口，两者都只能在应用侧实现。
 */
export interface CommunityCapabilities {
  encryptSecret(plain: string): Promise<string>
  decryptSecret(cipher: string): Promise<string>
  openPdfPreview(input: PdfPreviewInput, options?: { headers?: Record<string, string> }): Promise<void>
}

/** 社群集成配置：APP_ID、社群 ID 与 Cookie（加密）存 workbench.db 的 app_kv；Cookie 不出主进程。 */

interface Stored {
  version: 1
  appId: string
  communityId: string
  /** 密文；空串表示还没保存。 */
  cookieEnc: string
}

const KEY = 'community.config'
const EMPTY: Stored = { version: 1, appId: '', communityId: '', cookieEnc: '' }

/** 拉取用的完整配置（Cookie 已解密），只在主进程内流转。 */
interface Session {
  appId: string
  communityId: string
  cookie: string
}

function loadStored(db: WorkbenchDb): Stored {
  const raw = db.kvGet(KEY)
  if (raw === null) return { ...EMPTY }
  try {
    const parsed = JSON.parse(raw) as Partial<Stored>
    return {
      version: 1,
      appId: typeof parsed.appId === 'string' ? parsed.appId : '',
      communityId: typeof parsed.communityId === 'string' ? parsed.communityId : '',
      cookieEnc: typeof parsed.cookieEnc === 'string' ? parsed.cookieEnc : '',
    }
  } catch {
    return { ...EMPTY }
  }
}

function configInfo(db: WorkbenchDb): CommunityConfigInfo {
  const stored = loadStored(db)
  return {
    appId: stored.appId,
    communityId: stored.communityId,
    hasCookie: stored.cookieEnc !== '',
  }
}

/** 拉取用的完整配置；任一项缺失返回 null。 */
async function getConfig(
  db: WorkbenchDb,
  capabilities: CommunityCapabilities,
): Promise<Session | null> {
  const stored = loadStored(db)
  if (!stored.appId || !stored.communityId || !stored.cookieEnc) return null
  const cookie = await capabilities.decryptSecret(stored.cookieEnc)
  return cookie ? { appId: stored.appId, communityId: stored.communityId, cookie } : null
}

/** 保存配置；Cookie 传空串表示保留已保存的。 */
async function saveConfig(
  db: WorkbenchDb,
  capabilities: CommunityCapabilities,
  input: unknown,
): Promise<CommunityConfigInfo> {
  const raw = (input ?? {}) as Partial<CommunityConfigInput>
  const stored = loadStored(db)
  stored.appId = textValue(raw.appId).trim()
  stored.communityId = textValue(raw.communityId).trim()
  if (!stored.appId || !stored.communityId) throw new Error('APP_ID 与社群 ID 不能为空')
  const cookie = textValue(raw.cookie).trim()
  if (cookie) stored.cookieEnc = await capabilities.encryptSecret(cookie)
  db.kvSet(KEY, JSON.stringify(stored))
  return configInfo(db)
}

/**
 * 小鹅通社群接口：动态列表与动态详情（评论）。
 * 走 Node 的 https 而不是全局 fetch：要原样发送 Cookie 与 Referer，也不能让网络栈的 Cookie 罐掺进来。
 */

const BASE = 'https://quanzi.xiaoe-tech.com/xe.community.community_service/small_community/'
const LIST_PATH = BASE + 'xe.community/get_feeds_list/1.1.0'
const DETAIL_PATH = BASE + 'h5_feeds_detail'

/** 每页条数：官方前端用 10；接口实测 100 可用，全量只要约 95 次请求。 */
const PAGE_SIZE = 100
/** 详情接口一页取多少条顶层评论。 */
const COMMENT_PAGE_SIZE = 100
/** 楼中楼：一条顶层评论带多少条回复；实测 100 能把常见的回复串一次取全。 */
const REPLY_LIMIT = 100
const TIMEOUT_MS = 30_000
/** 请求之间随机等 0~1 秒：严格串行，不并发。 */
const MAX_GAP_MS = 1000

async function openSession(
  db: WorkbenchDb,
  capabilities: CommunityCapabilities,
): Promise<Session> {
  const config = await getConfig(db, capabilities)
  if (!config) throw new IpcError('尚未配置 Cookie、APP_ID 与社群 ID', { needsSetup: true })
  return config
}

function get(
  url: URL,
  headers: Record<string, string>,
  signal: AbortSignal,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const request = httpsGet(url, { headers }, (response) => {
      const chunks: Buffer[] = []
      response.on('data', (chunk: Buffer) => chunks.push(chunk))
      response.on('error', reject)
      response.on('end', () =>
        resolve({ status: response.statusCode ?? 0, body: Buffer.concat(chunks).toString('utf8') }),
      )
    })
    request.setTimeout(TIMEOUT_MS, () => request.destroy(new Error('请求超时')))
    request.on('error', reject)
    const abort = (): void => {
      request.destroy()
    }
    if (signal.aborted) abort()
    else signal.addEventListener('abort', abort, { once: true })
  })
}

function headers(session: Session): Record<string, string> {
  return {
    accept: 'application/json, text/plain, */*',
    'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
    'agent-type': 'pc',
    app_id: session.appId,
    login_app_id: session.appId,
    cookie: session.cookie,
    referer:
      `https://quanzi.xiaoe-tech.com/${session.communityId}/feed_list` +
      `?community_id=${session.communityId}&l_program=xe_know_pc&app_id=${session.appId}&share_type=12`,
  }
}

/** 小鹅通自己的域：下载附件时才把保存的社区 Cookie 发给它们，第三方 CDN 不送。 */
const FILE_COOKIE_HOSTS = ['xiaoe-tech.com', 'xiaoeknow.com']

function isXiaoeHost(value: unknown): boolean {
  if (typeof value !== 'string') return false
  try {
    const host = new URL(value).hostname.toLowerCase()
    return FILE_COOKIE_HOSTS.some((domain) => host === domain || host.endsWith('.' + domain))
  } catch {
    return false
  }
}

async function requestJson(
  path: string,
  params: Record<string, string>,
  session: Session,
  signal: AbortSignal,
): Promise<Raw> {
  const url = new URL(path)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  let response: { status: number; body: string }
  try {
    response = await get(url, headers(session), signal)
  } catch (error) {
    // 取消时让拉取流程按「已取消」收尾，不算失败
    if (signal.aborted) throw error
    throw new IpcError('请求失败：' + (error instanceof Error ? error.message : String(error)))
  }
  if (signal.aborted) throw new Error('已取消')
  // 登录态失效时接口会把请求导向登录页：这里不跟随跳转，也拿不到数据
  if (response.status !== 200)
    throw new IpcError('接口返回 HTTP ' + response.status + '，Cookie 可能已过期', {
      unauthenticated: true,
    })
  let json: unknown
  try {
    json = JSON.parse(response.body)
  } catch {
    throw new IpcError('接口没有返回数据，Cookie 可能已过期', { unauthenticated: true })
  }
  const envelope = bag(json)
  if (envelope.code !== 0)
    throw new IpcError(
      '接口返回 code=' +
        String(envelope.code) +
        '：' +
        text(envelope.msg) +
        '。Cookie 可能已过期，到 设置 → 里海的朋友们 更新',
      { unauthenticated: true },
    )
  return bag(envelope.data)
}

/** 一页动态列表；cursor 为空表示第一页。日期格式 YYYY-MM-DD，空串表示这一头不限制。 */
async function fetchPostPage(
  input: { page: number; cursor: string; startDate: string; endDate: string },
  session: Session,
  signal: AbortSignal,
): Promise<{ list: Raw[]; cursor: string }> {
  const data = await requestJson(
    LIST_PATH,
    {
      app_id: session.appId,
      community_id: session.communityId,
      feeds_list_type: '-1',
      order_filed: 'created_at',
      hide_exercise: '1',
      page: String(input.page),
      cursor: input.cursor,
      page_size: String(PAGE_SIZE),
      created_start_at: input.startDate,
      created_end_at: input.endDate,
    },
    session,
    signal,
  )
  return { list: list(data.list), cursor: text(data.cursor) }
}

interface RawComment {
  item: Raw
  /** 楼中楼回复所属的顶层评论；顶层评论与列表里的评论为 null。 */
  parent: number | null
}

/** 一页顶层评论，楼中楼回复摊平后跟在各自顶层评论后面；hasMore 为 false 表示已到最后一页。 */
async function fetchComments(
  postId: string,
  page: number,
  session: Session,
  signal: AbortSignal,
): Promise<{ comments: RawComment[]; hasMore: boolean }> {
  const data = await requestJson(
    DETAIL_PATH,
    {
      app_id: session.appId,
      community_id: session.communityId,
      feeds_id: postId,
      comment_order: 'desc',
      comment_order_filed: 'created_at',
      page: String(page),
      page_size: String(COMMENT_PAGE_SIZE),
      reply_limit: String(REPLY_LIMIT),
    },
    session,
    signal,
  )
  const top = list(bag(data.commentList).list)
  const comments: RawComment[] = []
  for (const item of top) {
    comments.push({ item, parent: null })
    for (const reply of list(bag(item.reply_comment_list).list))
      comments.push({ item: reply, parent: count(item.id) })
  }
  return { comments, hasMore: top.length >= COMMENT_PAGE_SIZE }
}

/** 两次请求之间的随机间隔；可被取消打断。 */
function pause(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const abort = (): void => {
      clearTimeout(timer)
      reject(new Error('已取消'))
    }
    timer = setTimeout(() => {
      signal.removeEventListener('abort', abort)
      resolve()
    }, Math.random() * MAX_GAP_MS)
    if (signal.aborted) abort()
    else signal.addEventListener('abort', abort, { once: true })
  })
}

/**
 * 接口对象 → 归档结构。只整理字段，不碰存储与网络；
 * 一次性迁入脚本也用它，保证迁入与拉取写出的行是同一个形状。
 */

/** 归档里的媒体地址一律 https：接口有四分之一给的是 http，而这些 CDN 都支持 https。 */
const secure = (value: unknown): string => text(value).replace(/^http:\/\//i, 'https://')

/** tags_content 是 JSON 字符串（{ text, mix_records, audio_records }），正文偶尔只存在这里。 */
function tagsText(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  try {
    return text(bag(JSON.parse(value)).text)
  } catch {
    return ''
  }
}

function authorOf(item: Raw): PostAuthor {
  return {
    id: text(item.user_id),
    name: text(item.nick_name),
    avatar: secure(item.wx_avatar),
    role: text(item.role_name),
  }
}

function mediaOf(item: Raw): PostData['images'][number] {
  return { url: secure(item.url), cover: secure(item.cover) }
}

function toPostData(post: Raw): PostData {
  const content = bag(post.content)
  // feeds_type：0 是纯文本动态，10 是问答；1（带标题的图文）与 20（文章）都归文章
  const kind: PostKind =
    post.feeds_type === 10 ? 'question' : post.feeds_type === 0 ? 'text' : 'article'
  const mix = list(content.mix_records).filter((item) => text(item.url))
  const files: PostData['files'] = list(post.file_json)
    .filter((item) => text(item.url))
    .map((item) => ({
      url: secure(item.url),
      name: text(item.name),
      size: countOrNull(item.size),
      downloads: countOrNull(item.down_num),
    }))
  // 极少数动态只有顶层的 file_url，没有 file_json
  if (!files.length && text(post.file_url))
    files.push({
      url: secure(post.file_url),
      name: text(post.file_name),
      size: countOrNull(post.file_size),
      downloads: null,
    })
  const question: PostData['question'] =
    kind === 'question' && (text(content.question_title) || text(content.question_text))
      ? {
          asker: text(bag(content.questioner_info).nick_name),
          askerAvatar: secure(bag(content.questioner_info).wx_avatar),
          title: text(content.question_title),
          text: text(content.question_text),
          images: list(content.question_mix_records)
            .map((item) => secure(item.url))
            .filter(Boolean),
        }
      : null
  // 点赞名单按用户去重：同一用户重复出现时只留一次
  const likeNames: string[] = []
  const seenLikes = new Set<string>()
  for (const item of list(post.praise_list)) {
    const name = text(item.nick_name)
    const id = text(item.user_id) || name
    if (!name || seenLikes.has(id)) continue
    seenLikes.add(id)
    likeNames.push(name)
  }
  return {
    kind,
    title: text(post.title),
    text: text(content.text) || tagsText(post.tags_content),
    rich: text(post.org_content),
    author: authorOf(post),
    ipPlace: text(post.ip_place),
    question,
    images: mix.filter((item) => item.type !== 'VIDEO').map(mediaOf),
    videos: mix.filter((item) => item.type === 'VIDEO').map(mediaOf),
    audios: list(content.audio_records)
      .filter((item) => text(item.url))
      .map((item) => ({
        url: secure(item.url),
        name: text(item.name),
        duration: countOrNull(item.duration),
      })),
    files,
    likes: count(post.zan_num),
    likeNames,
    commentCount: count(post.comment_count),
    shares: count(post.share_num),
    views: count(post.record_num),
    chosen: flag(post.is_chosen),
    notice: flag(post.is_notice),
  }
}

/**
 * parent 是楼中楼回复所属的顶层评论；详情接口把回复嵌在顶层评论下面，由调用方给出。
 * 列表接口把回复摊平，靠 type 与 main_comment_id 自己认。
 */
function toCommentData(item: Raw, parent: number | null = null): CommentData {
  const own = countOrNull(item.id)
  const main = countOrNull(item.main_comment_id)
  const nested = item.type === 1 || (main !== null && main !== own)
  return {
    author: authorOf(item),
    text: text(item.comment),
    replyTo: text(item.reply_nick_name),
    parentId: parent ?? (nested ? main : null),
    likes: count(item.praise_cnt),
    teacher: flag(item.is_teacher_comment),
    images: list(bag(item.comment_resource).image)
      .map((image) => secure(bag(image).url))
      .filter(Boolean),
  }
}

/** 社群归档的读写：动态、评论、接口原始响应三张表（ADR 0008）。界面按需查询，不整份读进渲染进程。 */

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
const INSERT_POST_SQL = `
  INSERT INTO community_posts (id, created_at, data, fetched_at) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    created_at = excluded.created_at, data = excluded.data, fetched_at = excluded.fetched_at
`
const INSERT_RAW_SQL = `
  INSERT INTO community_post_raw (post_id, raw) VALUES (?, ?)
  ON CONFLICT(post_id) DO UPDATE SET raw = excluded.raw
`
const INSERT_COMMENT_SQL = `
  INSERT INTO community_comments (id, post_id, created_at, data) VALUES (?, ?, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    post_id = excluded.post_id, created_at = excluded.created_at, data = excluded.data
`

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
  insertComment: StatementSync,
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

function scalar(
  db: WorkbenchDb,
  sql: string,
  params: Record<string, string | number> = {},
): number {
  const statement = db.prepare(sql)
  // node:sqlite 对语句里不存在的命名参数直接抛错：没有参数时不要传对象
  const row = (Object.keys(params).length ? statement.get(params) : statement.get()) as
    Record<string, SQLOutputValue> | undefined
  return Number(row?.n ?? 0)
}

/** 写入一页动态：连同接口原始响应与列表自带的评论预览，一个事务。 */
function upsertPosts(db: WorkbenchDb, posts: Raw[]): void {
  const stamp = new Date().toISOString()
  db.transaction(() => {
    // 一页只准备一次语句：逐行 prepare 会把一页写入变成几百次语句编译
    const insertPost = db.prepare(INSERT_POST_SQL)
    const insertRaw = db.prepare(INSERT_RAW_SQL)
    const insertComment = db.prepare(INSERT_COMMENT_SQL)
    for (const post of posts) {
      const id = text(post.id)
      if (!id) continue
      const createdAt = text(post.created_at)
      insertPost.run(id, createdAt, JSON.stringify(toPostData(post)), stamp)
      insertRaw.run(id, JSON.stringify(post))
      for (const item of list(bag(post.commentList).list))
        writeComment(insertComment, item.id, id, createdAt, item, null)
    }
  })
}

/** 写入一批评论；fallback 是评论自己没带时间时用的发帖时间。返回写入条数。 */
function upsertComments(
  db: WorkbenchDb,
  postId: string,
  comments: RawComment[],
  fallback: string,
): number {
  let written = 0
  db.transaction(() => {
    const insertComment = db.prepare(INSERT_COMMENT_SQL)
    for (const { item, parent } of comments)
      written += writeComment(insertComment, item.id, postId, fallback, item, parent)
  })
  return written
}

/** 已存评论数少于动态自己的评论数时，说明评论还没取全。 */
function needsComments(db: WorkbenchDb, postId: string, commentCount: number): boolean {
  return (
    commentCount >
    scalar(db, 'SELECT COUNT(*) AS n FROM community_comments WHERE post_id = @id', { id: postId })
  )
}

function stats(db: WorkbenchDb): CommunityStats {
  // 已存数每行数一次；近万条动态几十毫秒，够用
  const pending = scalar(
    db,
    `
    SELECT COUNT(*) AS n FROM community_posts
    WHERE json_extract(data, '$.commentCount') >
      (SELECT COUNT(*) FROM community_comments WHERE post_id = community_posts.id)
  `,
  )
  // created_at 是「YYYY-MM-DD HH:mm:ss」，字典序即时间序
  const range = db
    .prepare('SELECT MIN(created_at) AS first, MAX(created_at) AS last FROM community_posts')
    .get() as { first: string | null; last: string | null }
  return {
    posts: scalar(db, 'SELECT COUNT(*) AS n FROM community_posts'),
    comments: scalar(db, 'SELECT COUNT(*) AS n FROM community_comments'),
    pendingComments: pending,
    lastPullAt: lastPullAt(db),
    firstPostAt: range.first,
    lastPostAt: range.last,
  }
}

/** 上次拉取时间（ISO 字符串）；从没拉过为 null。 */
function lastPullAt(db: WorkbenchDb): string | null {
  return db.kvGet(COMMUNITY_LAST_PULL_KEY)
}

function setLastPullAt(db: WorkbenchDb, iso: string): void {
  db.kvSet(COMMUNITY_LAST_PULL_KEY, iso)
}

/** 归档里最新一条动态的日期（YYYY-MM-DD）；从没拉过时用它作为快捷拉取的起点。 */
function newestPostDay(db: WorkbenchDb): string | null {
  const row = db
    .prepare('SELECT created_at FROM community_posts ORDER BY created_at DESC LIMIT 1')
    .get() as PostRow | undefined
  return row ? row.created_at.slice(0, 10) : null
}

/** 分页查询动态；筛选条件都落在 data 的 JSON 上，由 SQLite 的 JSON 函数求值。 */
function queryPosts(db: WorkbenchDb, input: unknown): PostPage {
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
  const total = scalar(db, 'SELECT COUNT(*) AS n FROM community_posts' + filter, countParams)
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

function postDetail(db: WorkbenchDb, id: string): PostDetail | null {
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

interface Range {
  /** 起止日期（YYYY-MM-DD）；空串表示这一头不限制。 */
  startDate: string
  endDate: string
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** 三种拉取换算成接口要的起止日期。 */
function resolveRange(db: WorkbenchDb, request: PullRequest): Range {
  const today = todayIso()
  if (request.mode === 'full') return { startDate: '', endDate: '' }
  if (request.mode === 'quick') {
    // 从上次拉取时间那一天（含）到今天；两条都没有说明是全新归档，等于把全部动态拉一遍
    const anchor = lastPullAt(db) ?? newestPostDay(db)
    return { startDate: anchor ? toIsoDay(new Date(anchor)) : '', endDate: today }
  }
  const day = (value: unknown): string =>
    typeof value === 'string' && DAY.test(value) ? value : today
  return { startDate: day(request.startDate), endDate: day(request.endDate) }
}

/**
 * 快捷拉取与全量拉取一直覆盖到现在，成功后把上次拉取时间推进到这一次开始的时刻。
 * 区间拉取只有终点是今天、且起点不晚于已有归档的衔接点时，才与已归档的部分连得上。
 */
function advancesLastPull(db: WorkbenchDb, mode: PullMode, range: Range): boolean {
  if (mode !== 'range') return true
  if (range.endDate !== todayIso()) return false
  const last = lastPullAt(db)
  return last !== null && range.startDate <= toIsoDay(new Date(last))
}

/** 社群数据服务：配置、归档查询与后台拉取。公共方法即 IPC 面。 */
export class CommunityService {
  readonly #emit: Emit
  readonly #db: WorkbenchDb
  readonly #capabilities: CommunityCapabilities
  #state: PullState = createPullState()
  #controller: AbortController | null = null

  constructor(emit: Emit, db: WorkbenchDb, capabilities: CommunityCapabilities) {
    this.#emit = emit
    this.#db = db
    this.#capabilities = capabilities
  }

  /** 归档概况：动态数、评论数、待补全评论的动态数、上次拉取时间。 */
  stats(): CommunityStats {
    return stats(this.#db)
  }

  /** 分页查询动态。 */
  list(query: PostQuery): PostPage {
    return queryPosts(this.#db, query)
  }

  /** 一条动态与它的全部评论。 */
  detail(id: string): PostDetail | null {
    return postDetail(this.#db, id)
  }

  /** 下载 PDF 附件并在独立窗口预览；默认下载链接由主进程取回。 */
  previewPdf(input: PdfPreviewInput): Promise<OpResult<null>> {
    return opResult(async () => {
      let headers: Record<string, string> | undefined
      if (isXiaoeHost(input?.url)) {
        const session = await getConfig(this.#db, this.#capabilities)
        if (session) headers = { cookie: session.cookie }
      }
      await this.#capabilities.openPdfPreview(input, { headers })
      return null
    })
  }

  /** 配置状态；Cookie 不出主进程。 */
  config(): CommunityConfigInfo {
    return configInfo(this.#db)
  }

  /** 保存配置；Cookie 留空表示保留已保存的。 */
  saveConfig(input: CommunityConfigInput): Promise<OpResult<CommunityConfigInfo>> {
    return opResult(() => saveConfig(this.#db, this.#capabilities, input))
  }

  /** 发起拉取；未配置或已有拉取在进行时走结果信封。 */
  pull(request: PullRequest): Promise<OpResult<null>> {
    return opResult(async () => {
      await this.#start(request)
      return null
    })
  }

  cancelPull(): void {
    this.#controller?.abort()
  }

  pullState(): PullState {
    return { ...this.#state }
  }

  /** 订阅：主进程不执行，预加载把它接到 community:event:pull。 */
  onPull(_listener: (state: PullState) => void): () => void {
    throw new Error('订阅在预加载侧实现')
  }

  #update(patch: Partial<PullState>): void {
    this.#state = { ...this.#state, ...patch }
    this.#emit('pull', this.#state)
  }

  /** 发起拉取：校验配置后立即返回，任务在后台跑。同一时间只允许一个拉取。 */
  async #start(request: PullRequest): Promise<void> {
    if (this.#controller) throw new IpcError('已有拉取在进行，等它结束或先取消')
    const mode = request.mode
    if (mode !== 'quick' && mode !== 'range' && mode !== 'full')
      throw new IpcError('未知的拉取方式')
    const range = resolveRange(this.#db, { ...request, mode })
    if (range.startDate > range.endDate) throw new IpcError('开始日期不能晚于结束日期')

    const job = new AbortController()
    this.#controller = job
    let session: Session
    try {
      session = await openSession(this.#db, this.#capabilities)
    } catch (error) {
      this.#controller = null
      throw error
    }
    const started = new Date()
    this.#update({
      status: 'running',
      mode,
      phase: 'list',
      pages: 0,
      posts: 0,
      completed: 0,
      comments: 0,
      startedAt: started.toISOString(),
      finishedAt: null,
      message: null,
    })
    void this.#run(mode, range, started, session, job)
  }

  /** 给一条动态补全评论：详情接口每页 100 条顶层评论，楼中楼随顶层评论一起回来。 */
  async #completeComments(post: Raw, session: Session, signal: AbortSignal): Promise<void> {
    const postId = textValue(post.id)
    if (!needsComments(this.#db, postId, numValue(post.comment_count))) return
    let page = 1
    for (;;) {
      await pause(signal)
      const chunk = await fetchComments(postId, page, session, signal)
      const stored = upsertComments(this.#db, postId, chunk.comments, textValue(post.created_at))
      this.#update({ phase: 'comments', comments: this.#state.comments + stored })
      if (!chunk.hasMore) break
      page += 1
    }
    this.#update({ completed: this.#state.completed + 1 })
  }

  async #run(
    mode: PullMode,
    range: Range,
    started: Date,
    session: Session,
    job: AbortController,
  ): Promise<void> {
    const { signal } = job
    let first = true
    const gap = async (): Promise<void> => {
      // 第一次请求前不等；之后每两次请求之间随机 0~1 秒，严格串行
      if (first) first = false
      else await pause(signal)
    }
    try {
      let page = 1
      let cursor = ''
      for (;;) {
        await gap()
        const chunk = await fetchPostPage({ page, cursor, ...range }, session, signal)
        // 接口已按发帖日期筛选；这里再拦一道，别把早于起点的动态写进归档
        const floor = range.startDate ? range.startDate + ' 00:00:00' : ''
        const fresh = chunk.list.filter((post) => !floor || textValue(post.created_at) >= floor)
        upsertPosts(this.#db, fresh)
        this.#update({
          phase: 'list',
          pages: this.#state.pages + 1,
          posts: this.#state.posts + fresh.length,
        })
        for (const post of fresh) await this.#completeComments(post, session, signal)
        // 本页为空或游标不动说明取到了头；出现早于起点的动态说明区间取完了
        if (
          fresh.length < chunk.list.length ||
          !chunk.list.length ||
          !chunk.cursor ||
          chunk.cursor === cursor
        )
          break
        cursor = chunk.cursor
        page += 1
      }
      if (advancesLastPull(this.#db, mode, range)) setLastPullAt(this.#db, started.toISOString())
      this.#update({ status: 'done', phase: null, finishedAt: new Date().toISOString() })
    } catch (error) {
      const cancelled = signal.aborted
      this.#update({
        status: cancelled ? 'cancelled' : 'failed',
        phase: null,
        finishedAt: new Date().toISOString(),
        message: cancelled ? null : error instanceof Error ? error.message : String(error),
      })
    } finally {
      this.#controller = null
    }
  }
}
