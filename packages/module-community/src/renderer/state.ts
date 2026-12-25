/**
 * 里海的朋友们模块状态：列表协议在 post-list，拉取在 pull，这里只留筛选、归档概况、配置与 PDF 预览。
 * 内置响应式（ADR 0005）；动态不进实体缓存，列表走数据服务的分页查询（ADR 0008）。
 */
import { computed, ref, shallowRef } from 'vue'
import { service } from '@workbench/shell/data/service'
import { toast } from '@workbench/shell/shell/state'
import type {
  AttachmentFilter,
  CommunityConfigInfo,
  CommunityStats,
  KindFilter,
  PostFile,
  SearchScope,
} from '@workbench/contracts/types'
import type { StatusItem } from '@workbench/shell/shell/types'
import { formatCount, postRange } from './format'
import { createPostList } from './post-list'
import { createPullRun } from './pull'

// ── 筛选 ────────────────────────────────────────────────
export const keyword = ref('')
export const scope = ref<SearchScope>('all')
export const attachment = ref<AttachmentFilter>('any')
export const kind = ref<KindFilter>('all')

export const filtersActive = computed(
  () => Boolean(keyword.value) || attachment.value !== 'any' || kind.value !== 'all',
)

/** 列表的输入：post-list 监视这份快照，任一字段变了都从头加载。 */
export const postList = createPostList(
  computed(() => ({
    keyword: keyword.value.trim(),
    scope: scope.value,
    attachment: attachment.value,
    kind: kind.value,
  })),
)

export function resetFilters(): void {
  keyword.value = ''
  scope.value = 'all'
  attachment.value = 'any'
  kind.value = 'all'
}

// ── 归档概况与配置 ───────────────────────────────────────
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

export async function refreshStats(): Promise<void> {
  stats.value = await service.community.stats()
}

async function refreshConfig(): Promise<void> {
  config.value = await service.community.config()
}

// ── 拉取 ────────────────────────────────────────────────
export const pullRun = createPullRun({
  onSettled: () => {
    // 跑完、取消、失败都重读列表与统计：已经写进归档的页要显示出来
    void refreshStats()
    postList.refresh()
  },
})

/** 模块状态栏条目：拉取中显示进度，空闲时显示归档概况。 */
export const status = computed<StatusItem[]>(() =>
  pullRun.pulling.value
    ? [{ text: pullRun.text.value, tone: 'accent' }]
    : [
        {
          text:
            formatCount(stats.value.posts) +
            ' 条动态 · ' +
            formatCount(stats.value.comments) +
            ' 条评论',
        },
        {
          text: postRange(stats.value.firstPostAt, stats.value.lastPostAt) ?? '还没有动态',
          tone: 'muted',
        },
      ],
)

// ── 灯箱 ────────────────────────────────────────────────
/** 灯箱里正在看的大图。 */
export const lightbox = ref<string | null>(null)

// ── PDF 预览 ─────────────────────────────────────────────
/** 正在下载或打开预览窗口的 PDF 地址；按钮据此显示加载态。 */
export const pdfLoading = ref<Set<string>>(new Set())

/** 打开 PDF 附件预览；同一个附件同时只发一次请求，失败给提示。 */
export async function previewPdf(file: PostFile): Promise<void> {
  if (pdfLoading.value.has(file.url)) return
  pdfLoading.value.add(file.url)
  try {
    const result = await service.community.previewPdf({ url: file.url, name: file.name })
    if (!result.ok) toast(result.message ?? 'PDF 预览失败', 'danger')
  } finally {
    pdfLoading.value.delete(file.url)
  }
}

/**
 * 模块初始化：接进度推送、读概况。视图挂载时调用一次（幂等）；
 * 列表只在还没加载过时取第一页，切回来时保留已加载的内容。
 */
export async function initCommunity(): Promise<void> {
  const first = await pullRun.init()
  if (first) void refreshConfig()
  void refreshStats()
  postList.ensureLoaded()
}
