/**
 * 动态列表：分页协议（页码、请求序号、去重、评论预览合并、滚动复位）都收在这里。
 * 筛选是输入；列表只认「筛选变了就从头加载」这一条规则。
 */
import { ref, shallowRef, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue'
import { service } from '@workbench/shell/data/service'
import type {
  AttachmentFilter,
  Comment,
  KindFilter,
  Post,
  PostDetail,
  SearchScope,
} from '@workbench/contracts/types'

const PAGE_SIZE = 20

/** 列表的筛选输入：任一字段变了都从头加载。 */
export interface PostFilter {
  keyword: string
  scope: SearchScope
  attachment: AttachmentFilter
  kind: KindFilter
}

export interface PostList {
  items: ShallowRef<Post[]>
  /** 卡片上的评论预览，按动态 id 取。 */
  previews: ShallowRef<Record<string, Comment[]>>
  total: Ref<number>
  hasMore: Ref<boolean>
  loading: Ref<boolean>
  error: Ref<string | null>
  selectedId: Ref<string | null>
  detail: ShallowRef<PostDetail | null>
  /** 换了筛选或拉取完成后从头加载。 */
  refresh(): void
  /** 取下一页；加载中或已经到底时什么都不做。 */
  loadMore(): void
  /** 选中一条动态并取它的评论。 */
  select(id: string): void
  /** 还没取过第一页时取第一页；切回页面时保留已加载的内容。 */
  ensureLoaded(): void
  /** 列表从头加载时通知视图（把滚动条拨回顶部）；返回取消订阅的函数。 */
  onReset(listener: () => void): () => void
}

export function createPostList(filters: ComputedRef<PostFilter>): PostList {
  const items = shallowRef<Post[]>([])
  const previews = shallowRef<Record<string, Comment[]>>({})
  const total = ref(0)
  const hasMore = ref(true)
  const loading = ref(false)
  const error = ref<string | null>(null)
  const selectedId = ref<string | null>(null)
  const detail = shallowRef<PostDetail | null>(null)
  const resetListeners = new Set<() => void>()

  let page = 0
  let listSeq = 0
  let detailSeq = 0

  async function fetchPage(pageNumber: number): Promise<void> {
    const seq = ++listSeq
    loading.value = true
    error.value = null
    try {
      const result = await service.community.list({
        ...filters.value,
        page: pageNumber,
        pageSize: PAGE_SIZE,
      })
      if (seq !== listSeq) return
      if (pageNumber === 1) {
        items.value = result.posts
        previews.value = result.previews
      } else {
        // 翻页途中若有新动态插到前面，同一页可能与已有的是同一条
        const known = new Set(items.value.map((post) => post.id))
        items.value = [...items.value, ...result.posts.filter((post) => !known.has(post.id))]
        previews.value = { ...previews.value, ...result.previews }
      }
      page = result.page
      total.value = result.total
      hasMore.value = result.hasMore
    } catch (cause) {
      if (seq === listSeq) error.value = cause instanceof Error ? cause.message : String(cause)
    } finally {
      if (seq === listSeq) loading.value = false
    }
  }

  function refresh(): void {
    page = 0
    hasMore.value = true
    items.value = []
    previews.value = {}
    // 换了筛选条件或拉取后列表变了，检查器里那条可能已经不在列表里
    selectedId.value = null
    detail.value = null
    // 在途的详情请求作废：它可能在清空之后才返回，不能把旧详情写回来
    detailSeq += 1
    for (const listener of resetListeners) listener()
    void fetchPage(1)
  }

  function loadMore(): void {
    if (loading.value || !hasMore.value) return
    void fetchPage(page + 1)
  }

  async function loadDetail(id: string): Promise<void> {
    const seq = ++detailSeq
    const result = await service.community.detail(id)
    if (seq === detailSeq) detail.value = result
  }

  function select(id: string): void {
    if (selectedId.value === id) return
    selectedId.value = id
    detail.value = null
    void loadDetail(id)
  }

  function ensureLoaded(): void {
    if (page > 0 || loading.value || items.value.length > 0) return
    void fetchPage(1)
  }

  function onReset(listener: () => void): () => void {
    resetListeners.add(listener)
    return () => resetListeners.delete(listener)
  }

  // 任一筛选变了都从头加载
  watch(filters, refresh)

  return {
    items,
    previews,
    total,
    hasMore,
    loading,
    error,
    selectedId,
    detail,
    refresh,
    loadMore,
    select,
    ensureLoaded,
    onReset,
  }
}
