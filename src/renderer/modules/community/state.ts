/** 里海的朋友们模块状态：内置响应式（ADR 0005）；动态不进实体缓存，列表走数据服务的分页查询（ADR 0008）。 */
import { computed, ref, shallowRef, watch } from 'vue'
import { service } from '@renderer/data/service'
import { navigate } from '@renderer/shell/navigate'
import { toast } from '@renderer/shell/state'
import { createPullState } from '@shared/types'
import type {
  AttachmentFilter,
  Comment,
  CommunityConfigInfo,
  CommunityStats,
  KindFilter,
  Post,
  PostDetail,
  PullMode,
  PullRequest,
  PullState,
  SearchScope,
} from '@shared/types'
import { formatCount } from './format'

const PAGE_SIZE = 20

// ── 筛选 ────────────────────────────────────────────────
export const keyword = ref('')
export const scope = ref<SearchScope>('all')
export const attachment = ref<AttachmentFilter>('any')
export const kind = ref<KindFilter>('all')

export const filtersActive = computed(
  () => Boolean(keyword.value) || attachment.value !== 'any' || kind.value !== 'all',
)

// ── 列表 ────────────────────────────────────────────────
export const posts = shallowRef<Post[]>([])
/** 卡片上的评论预览，按动态 id 取。 */
export const previews = shallowRef<Record<string, Comment[]>>({})
export const total = ref(0)
export const hasMore = ref(true)
export const loading = ref(false)
export const loadError = ref<string | null>(null)
/** 重新从头加载时自增，视图据此把滚动条拨回顶部。 */
export const resetTick = ref(0)

// ── 概况、配置、拉取 ─────────────────────────────────────
export const stats = shallowRef<CommunityStats>({
  posts: 0,
  comments: 0,
  pendingComments: 0,
  lastPullAt: null,
  firstPostAt: null,
  lastPostAt: null,
})
export const config = shallowRef<CommunityConfigInfo>({
  appId: '',
  communityId: '',
  hasCookie: false,
})
export const pull = shallowRef<PullState>(createPullState())
export const dialog = ref<'range' | 'full' | null>(null)
export const pulling = computed(() => pull.value.status === 'running')

// ── 选中与详情 ──────────────────────────────────────────
export const selectedId = ref<string | null>(null)
export const detail = shallowRef<PostDetail | null>(null)
/** 灯箱里正在看的大图。 */
export const lightbox = ref<string | null>(null)
/** 模块侧边栏注册的搜索聚焦动作，「/」快捷键调用它。 */
export const searchFocus = shallowRef<(() => void) | null>(null)

let page = 0
let listSeq = 0
let detailSeq = 0

async function fetchPage(pageNumber: number): Promise<void> {
  const seq = ++listSeq
  loading.value = true
  loadError.value = null
  try {
    const result = await service.community.list({
      keyword: keyword.value.trim(),
      scope: scope.value,
      attachment: attachment.value,
      kind: kind.value,
      page: pageNumber,
      pageSize: PAGE_SIZE,
    })
    if (seq !== listSeq) return
    if (pageNumber === 1) {
      posts.value = result.posts
      previews.value = result.previews
    } else {
      // 翻页途中若有新动态插到前面，同一页可能与已有的是同一条
      const known = new Set(posts.value.map((post) => post.id))
      posts.value = [...posts.value, ...result.posts.filter((post) => !known.has(post.id))]
      previews.value = { ...previews.value, ...result.previews }
    }
    page = result.page
    total.value = result.total
    hasMore.value = result.hasMore
  } catch (error) {
    if (seq === listSeq) loadError.value = error instanceof Error ? error.message : String(error)
  } finally {
    if (seq === listSeq) loading.value = false
  }
}

export function reload(): void {
  page = 0
  hasMore.value = true
  posts.value = []
  previews.value = {}
  // 换了筛选条件或拉取后列表变了，检查器里那条可能已经不在列表里
  selectedId.value = null
  detail.value = null
  resetTick.value += 1
  void fetchPage(1)
}

export function loadMore(): void {
  if (loading.value || !hasMore.value) return
  void fetchPage(page + 1)
}

export function resetFilters(): void {
  keyword.value = ''
  scope.value = 'all'
  attachment.value = 'any'
  kind.value = 'all'
}

export function focusSearch(): void {
  searchFocus.value?.()
}

// 任一筛选变了都从头加载
watch([keyword, scope, attachment, kind], reload)

export function select(id: string): void {
  if (selectedId.value === id) return
  selectedId.value = id
  detail.value = null
  void loadDetail(id)
}

export function clearSelection(): void {
  selectedId.value = null
  detail.value = null
}

async function loadDetail(id: string): Promise<void> {
  const seq = ++detailSeq
  const result = await service.community.detail(id)
  if (seq === detailSeq) detail.value = result
}

export async function refreshStats(): Promise<void> {
  stats.value = await service.community.stats()
}

async function refreshConfig(): Promise<void> {
  config.value = await service.community.config()
}

/** 拉取进度文案：工具栏与状态栏共用。 */
export const pullText = computed(() => {
  const state = pull.value
  if (state.phase === 'comments')
    return (
      '补全评论 · 已补 ' +
      formatCount(state.completed) +
      ' 条动态 · ' +
      formatCount(state.comments) +
      ' 条评论'
    )
  return '拉取中 · 第 ' + formatCount(state.pages) + ' 页 · ' + formatCount(state.posts) + ' 条动态'
})

const MODE_TEXT: Record<PullMode, string> = {
  quick: '快捷拉取',
  range: '区间拉取',
  full: '全量拉取',
}

function onPullState(state: PullState): void {
  const before = pull.value.status
  pull.value = state
  if (state.status === 'running') return
  void refreshStats()
  // 跑完、取消、失败都重读列表：已经写进归档的页要显示出来
  if (before !== 'running') return
  reload()
  if (state.status === 'done')
    toast(
      MODE_TEXT[state.mode ?? 'quick'] +
        '完成：列表 ' +
        formatCount(state.pages) +
        ' 页，动态 ' +
        formatCount(state.posts) +
        ' 条，补全评论 ' +
        formatCount(state.completed) +
        ' 条动态',
      'success',
    )
  else if (state.status === 'failed') toast(state.message ?? '拉取失败', 'danger')
  else if (state.status === 'cancelled') toast('已取消拉取，已取回的部分已保存', 'info')
}

export async function startPull(request: PullRequest): Promise<void> {
  if (pulling.value) return
  dialog.value = null
  const result = await service.community.pull(request)
  if (result.ok) return
  toast(result.message ?? '拉取失败', 'danger')
  // 没配置或 Cookie 失效：直接送到设置分区
  if (result.needsSetup || result.unauthenticated) navigate('/settings/community')
}

/** 快捷拉取：上次拉取时间那一天到今天。 */
export function quickPull(): void {
  void startPull({ mode: 'quick' })
}

export function cancelPull(): void {
  void service.community.cancelPull()
}

/**
 * 模块初始化：接进度推送、读概况。视图挂载时调用一次；
 * 列表只在还没加载过时取第一页，切回来时保留已加载的内容。
 */
let inited = false
export async function initCommunity(): Promise<void> {
  if (!inited) {
    inited = true
    service.community.onPull(onPullState)
    void refreshConfig()
    pull.value = await service.community.pullState()
  }
  void refreshStats()
  if (!loading.value && page === 0 && posts.value.length === 0) void fetchPage(1)
}
