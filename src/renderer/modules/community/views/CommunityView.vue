<script setup lang="ts">
import { ChevronDown, Inbox, RefreshCw, Search, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Content from '@renderer/shell/components/Content.vue'
import { navigate } from '@renderer/shell/navigate'
import UiButton from '@renderer/ui/UiButton.vue'
import UiEmpty from '@renderer/ui/UiEmpty.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiInput from '@renderer/ui/UiInput.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import UiSegmented from '@renderer/ui/UiSegmented.vue'
import UiSkeleton from '@renderer/ui/UiSkeleton.vue'
import UiSpinner from '@renderer/ui/UiSpinner.vue'
import {
  config,
  filtersActive,
  initCommunity,
  keyword,
  lightbox,
  postList,
  pullRun,
  resetFilters,
  scope,
  searchFocus,
  stats,
  status,
} from '../state'
import CommunityInspector from '../components/CommunityInspector.vue'
import CommunitySidebar from '../components/CommunitySidebar.vue'
import PostCard from '../components/PostCard.vue'
import PullDialogs from '../components/PullDialogs.vue'

// 视图只认列表与拉取这两个对象，分页与进度规则都留在模块里
const {
  items: posts,
  previews,
  loading,
  error: loadError,
  hasMore,
  selectedId,
  select,
  loadMore,
  refresh: reload,
  onReset,
} = postList
const { pulling, text: pullText, dialog, cancel: cancelPull, quick: quickPull } = pullRun

const searchInput = ref<InstanceType<typeof UiInput> | null>(null)
const body = ref<HTMLElement | null>(null)
const sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

// ── 搜索：输入停顿 300ms 再搜，回车立即搜 ────────────────
const SCOPE_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'author', label: '作者' },
  { value: 'content', label: '内容' },
] as const

const draft = ref(keyword.value)
let timer: number | undefined

function syncDraft(value: string): void {
  // 「清除筛选」等外部改动 keyword 时，取消未触发的防抖并回填输入框
  window.clearTimeout(timer)
  if (draft.value.trim() !== value) draft.value = value
}

function searchNow(): void {
  window.clearTimeout(timer)
  keyword.value = draft.value.trim()
}

function clearSearch(): void {
  draft.value = ''
  searchNow()
}

function onScope(value: string): void {
  if (value === 'all' || value === 'author' || value === 'content') scope.value = value
}

// 从头重新加载时把滚动条拨回顶部；列表不认识滚动容器，由视图订阅复位
function scrollToTop(): void {
  if (body.value) body.value.scrollTop = 0
}

let stopListReset: (() => void) | undefined

// 模块视图每次切进来都会重新挂载；状态留在模块单例里，这里只负责接上滚动加载
onMounted(async () => {
  stopListReset = onReset(scrollToTop)
  await initCommunity()
  searchFocus.value = () => searchInput.value?.focus()
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) loadMore()
  })
  if (sentinel.value) observer.observe(sentinel.value)
})

onBeforeUnmount(() => {
  stopListReset?.()
  observer?.disconnect()
  window.clearTimeout(timer)
  searchFocus.value = null
})

watch(draft, (value) => {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    keyword.value = value.trim()
  }, 300)
})

watch(keyword, syncDraft)

const empty = computed(() => !loading.value && posts.value.length === 0)

function openSettings(): void {
  navigate('/settings/community')
}

// ── 灯箱：原生 dialog，点任意处或按 Esc 关闭 ──────────────
const lightboxEl = ref<HTMLDialogElement | null>(null)
watch(lightbox, (url) => {
  const el = lightboxEl.value
  if (!el) return
  if (url && !el.open) el.showModal()
  else if (!url && el.open) el.close()
})
</script>

<template>
  <Content
    class="community"
    inspector-title="评论与点赞"
    :inspector="selectedId !== null"
    :status="status"
  >
    <template #sidebar><CommunitySidebar /></template>
    <template #inspector><CommunityInspector /></template>
    <template #toolbar>
      <UiInput
        ref="searchInput"
        v-model="draft"
        class="community__search"
        type="search"
        label="搜索动态"
        placeholder="搜索作者或内容"
        @enter="searchNow"
      >
        <template #prefix><Search aria-hidden="true" /></template>
        <template v-if="draft" #suffix>
          <UiIconButton :icon="X" label="清除搜索" size="sm" @click="clearSearch" />
        </template>
      </UiInput>
      <UiSegmented
        v-if="keyword"
        :model-value="scope"
        :options="SCOPE_OPTIONS"
        label="搜索范围"
        @update:model-value="onScope"
      />

      <div v-if="pulling" class="community__progress" role="status">
        <progress class="community__bar"></progress>
        <span class="community__progress-text">{{ pullText }}</span>
        <UiButton size="sm" :icon="X" @click="cancelPull()">取消</UiButton>
      </div>

      <span class="content__toolbar-spacer"></span>
      <UiButton
        variant="primary"
        :icon="RefreshCw"
        :loading="pulling"
        label="拉取新动态（F5）"
        @click="quickPull()"
      >
        拉取新动态
      </UiButton>
      <UiMenu align="end">
        <template #trigger="{ trigger }">
          <UiButton v-bind="trigger" :icon="ChevronDown" :loading="pulling" label="更多拉取方式">
            更多方式
          </UiButton>
        </template>
        <UiMenuItem @select="dialog = 'range'">区间拉取…</UiMenuItem>
        <UiMenuItem @select="dialog = 'full'">全量拉取…</UiMenuItem>
      </UiMenu>
    </template>

    <div ref="body" class="module__body community__body">
      <div class="community__stream">
        <UiEmpty
          v-if="empty && !loadError && stats.posts === 0"
          :icon="Inbox"
          title="还没有动态"
          :description="
            config.hasCookie
              ? '全量拉取会把社群的全部动态取回来'
              : '先到 设置 → 里海的朋友们 填写 Cookie、APP_ID 与社群 ID，再全量拉取'
          "
        >
          <UiButton v-if="config.hasCookie" variant="primary" @click="dialog = 'full'">
            全量拉取
          </UiButton>
          <UiButton v-else @click="openSettings">去设置</UiButton>
        </UiEmpty>

        <UiEmpty
          v-else-if="empty && !loadError && filtersActive"
          :icon="Inbox"
          title="没有匹配的动态"
          description="换个关键词，或清除筛选"
        >
          <UiButton @click="resetFilters">清除筛选</UiButton>
        </UiEmpty>

        <!-- 首屏还没拉回数据：骨架卡片先占住版面 -->
        <template v-if="loading && posts.length === 0">
          <div v-for="i in 3" :key="'sk' + i" class="post community__sk-card" aria-hidden="true">
            <div class="post__head">
              <UiSkeleton round width="var(--post-avatar)" height="var(--post-avatar)" />
              <div class="community__sk-lines">
                <UiSkeleton :width="34 + (i % 3) * 10 + '%'" height="0.95em" />
                <UiSkeleton width="42%" height="0.8em" />
              </div>
            </div>
            <UiSkeleton height="0.9em" />
            <UiSkeleton class="community__sk-line" width="88%" height="0.9em" />
            <UiSkeleton class="community__sk-line" width="56%" height="0.9em" />
          </div>
        </template>

        <PostCard
          v-for="post in posts"
          :key="post.id"
          :post="post"
          :comments="previews[post.id] ?? []"
          :active="post.id === selectedId"
          @select="select(post.id)"
          @preview="lightbox = $event"
        />

        <div ref="sentinel" class="community__sentinel" role="status">
          <UiSpinner v-if="loading" size="sm" />
          <UiButton v-else-if="loadError" size="sm" @click="reload">加载失败，重试</UiButton>
          <span v-else-if="posts.length && !hasMore">已经到底了</span>
        </div>
      </div>
    </div>

    <PullDialogs />

    <dialog
      ref="lightboxEl"
      class="community-lightbox"
      aria-label="查看大图"
      @click="lightbox = null"
      @close="lightbox = null"
    >
      <img v-if="lightbox" :src="lightbox" alt="" />
    </dialog>
  </Content>
</template>

<style>
.community__body {
  padding: var(--page-pad);
}

.community__stream {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
  max-width: var(--community-stream-w);
  margin-inline: auto;
}

.community__progress {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.community__bar {
  flex: none;
  width: var(--community-progress-w);
  height: var(--community-progress-h);
  accent-color: var(--accent-solid);
}

.community__progress-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* 工具栏上的搜索框：固定宽度，不随窗口拉伸 */
.community__search {
  width: var(--community-search-w);
}

/* 用自绘的清除按钮，不要 Chromium 给 search 输入框的原生小叉 */
.community__search input[type='search']::-webkit-search-cancel-button {
  display: none;
}

.community__sentinel {
  display: flex;
  justify-content: center;
  padding: var(--space-7);
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

/* 首屏骨架卡片：复用 .post 的盒子外观，行距沿用卡片节奏 */
.community__sk-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.community__sk-lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.community__sk-line {
  margin-block-start: var(--space-1);
}

.community-lightbox {
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-out;
}

.community-lightbox::backdrop {
  background: var(--color-bg-backdrop);
}

.community-lightbox img {
  display: block;
  max-width: calc(100vw - var(--community-lightbox-margin) * 2);
  max-height: calc(100vh - var(--community-lightbox-margin) * 2);
  object-fit: contain;
}
</style>
