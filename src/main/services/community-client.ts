/**
 * 小鹅通社群接口：动态列表与动态详情（评论）。
 * 走 Node 的 https 而不是全局 fetch：要原样发送 Cookie 与 Referer，也不能让网络栈的 Cookie 罐掺进来。
 */
import { get as httpsGet } from 'node:https'
import { getConfig } from './community-config'
import type { Session } from './community-config'
import { bag, count, list, text } from './community-json'
import type { Raw } from './community-json'

const BASE = 'https://quanzi.xiaoe-tech.com/xe.community.community_service/small_community/'
const LIST_PATH = BASE + 'xe.community/get_feeds_list/1.1.0'
const DETAIL_PATH = BASE + 'h5_feeds_detail'

/** 每页条数：官方前端用 10；接口实测 100 可用，全量只要约 95 次请求。 */
export const PAGE_SIZE = 100
/** 详情接口一页取多少条顶层评论。 */
const COMMENT_PAGE_SIZE = 100
/** 楼中楼：一条顶层评论带多少条回复；实测 100 能把常见的回复串一次取全。 */
const REPLY_LIMIT = 100
const TIMEOUT_MS = 30_000
/** 请求之间随机等 0~1 秒：严格串行，不并发。 */
const MAX_GAP_MS = 1000

/** 结构化的社群错误：unauthenticated 表示 Cookie 失效，needsSetup 表示还没配置。 */
export class CommunityError extends Error {
  readonly unauthenticated: boolean
  readonly needsSetup: boolean

  constructor(message: string, options: { unauthenticated?: boolean; needsSetup?: boolean } = {}) {
    super(message)
    this.name = 'CommunityError'
    this.unauthenticated = options.unauthenticated === true
    this.needsSetup = options.needsSetup === true
  }
}

export async function openSession(): Promise<Session> {
  const config = await getConfig()
  if (!config) throw new CommunityError('尚未配置 Cookie、APP_ID 与社群 ID', { needsSetup: true })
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
    throw new CommunityError(
      '请求失败：' + (error instanceof Error ? error.message : String(error)),
    )
  }
  if (signal.aborted) throw new Error('已取消')
  // 登录态失效时接口会把请求导向登录页：这里不跟随跳转，也拿不到数据
  if (response.status !== 200)
    throw new CommunityError('接口返回 HTTP ' + response.status + '，Cookie 可能已过期', {
      unauthenticated: true,
    })
  let json: unknown
  try {
    json = JSON.parse(response.body)
  } catch {
    throw new CommunityError('接口没有返回数据，Cookie 可能已过期', { unauthenticated: true })
  }
  const envelope = bag(json)
  if (envelope.code !== 0)
    throw new CommunityError(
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
export async function fetchPostPage(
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

export interface RawComment {
  item: Raw
  /** 楼中楼回复所属的顶层评论；顶层评论与列表里的评论为 null。 */
  parent: number | null
}

/** 一页顶层评论，楼中楼回复摊平后跟在各自顶层评论后面；hasMore 为 false 表示已到最后一页。 */
export async function fetchComments(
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
export function pause(signal: AbortSignal): Promise<void> {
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
