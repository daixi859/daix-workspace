/**
 * 拉取：把社群动态从远端取回归档。任务跑在主进程，切走模块不中断；进度经 IPC 推给渲染进程。
 * 归档只增不删：同一动态再次取到就整行覆盖，远端已删除的本机仍保留（ADR 0008）。
 */
import { BrowserWindow } from 'electron'
import { IPC } from '@shared/api'
import { createPullState } from '@shared/types'
import type { PullMode, PullRequest, PullState } from '@shared/types'
import {
  CommunityError,
  fetchComments,
  fetchPostPage,
  openSession,
  pause,
} from './community-client'
import type { Session } from './community-config'
import type { Raw } from './community-json'
import * as archive from './community-store'
import { numValue, textValue, todayIso, toIsoDay } from './day'

interface Range {
  /** 起止日期（YYYY-MM-DD）；空串表示这一头不限制。 */
  startDate: string
  endDate: string
}

const DAY = /^\d{4}-\d{2}-\d{2}$/

let state: PullState = createPullState()
let controller: AbortController | null = null

export function pullState(): PullState {
  return { ...state }
}

function update(patch: Partial<PullState>): void {
  state = { ...state, ...patch }
  BrowserWindow.getAllWindows()[0]?.webContents.send(IPC.communityPullEvent, state)
}

export function cancelPull(): void {
  controller?.abort()
}

/** 三种拉取换算成接口要的起止日期。 */
function resolveRange(request: PullRequest): Range {
  const today = todayIso()
  if (request.mode === 'full') return { startDate: '', endDate: '' }
  if (request.mode === 'quick') {
    // 从上次拉取时间那一天（含）到今天；两条都没有说明是全新归档，等于把全部动态拉一遍
    const anchor = archive.lastPullAt() ?? archive.newestPostDay()
    return { startDate: anchor ? toIsoDay(new Date(anchor)) : '', endDate: today }
  }
  const day = (value: unknown): string =>
    typeof value === 'string' && DAY.test(value) ? value : today
  return { startDate: day(request.startDate), endDate: day(request.endDate) }
}

/** 发起拉取：校验配置后立即返回，任务在后台跑。同一时间只允许一个拉取。 */
export async function startPull(input: unknown): Promise<void> {
  if (controller) throw new CommunityError('已有拉取在进行，等它结束或先取消')
  const request = (input ?? {}) as Partial<PullRequest>
  const mode = request.mode
  if (mode !== 'quick' && mode !== 'range' && mode !== 'full')
    throw new CommunityError('未知的拉取方式')
  const range = resolveRange({ ...request, mode })
  if (range.startDate > range.endDate) throw new CommunityError('开始日期不能晚于结束日期')

  const job = new AbortController()
  controller = job
  let session: Session
  try {
    session = await openSession()
  } catch (error) {
    controller = null
    throw error
  }
  const started = new Date()
  update({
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
  void run(mode, range, started, session, job)
}

/**
 * 快捷拉取与全量拉取一直覆盖到现在，成功后把上次拉取时间推进到这一次开始的时刻。
 * 区间拉取只有终点是今天、且起点不晚于已有归档的衔接点时，才与已归档的部分连得上。
 */
function advancesLastPull(mode: PullMode, range: Range): boolean {
  if (mode !== 'range') return true
  if (range.endDate !== todayIso()) return false
  const last = archive.lastPullAt()
  return last !== null && range.startDate <= toIsoDay(new Date(last))
}

/** 给一条动态补全评论：详情接口每页 100 条顶层评论，楼中楼随顶层评论一起回来。 */
async function completeComments(post: Raw, session: Session, signal: AbortSignal): Promise<void> {
  const postId = textValue(post.id)
  if (!archive.needsComments(postId, numValue(post.comment_count))) return
  let page = 1
  for (;;) {
    await pause(signal)
    const chunk = await fetchComments(postId, page, session, signal)
    const stored = archive.upsertComments(postId, chunk.comments, textValue(post.created_at))
    update({ phase: 'comments', comments: state.comments + stored })
    if (!chunk.hasMore) break
    page += 1
  }
  update({ completed: state.completed + 1 })
}

async function run(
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
      archive.upsertPosts(fresh)
      update({ phase: 'list', pages: state.pages + 1, posts: state.posts + fresh.length })
      for (const post of fresh) await completeComments(post, session, signal)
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
    if (advancesLastPull(mode, range)) archive.setLastPullAt(started.toISOString())
    update({ status: 'done', phase: null, finishedAt: new Date().toISOString() })
  } catch (error) {
    const cancelled = signal.aborted
    update({
      status: cancelled ? 'cancelled' : 'failed',
      phase: null,
      finishedAt: new Date().toISOString(),
      message: cancelled ? null : error instanceof Error ? error.message : String(error),
    })
  } finally {
    controller = null
  }
}
