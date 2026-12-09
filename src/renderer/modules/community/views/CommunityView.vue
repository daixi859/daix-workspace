<script setup lang="ts">
import { ChevronDown, Inbox, RefreshCw, X } from '@lucide/vue'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { navigate } from '@renderer/shell/navigate'
import UiButton from '@renderer/ui/UiButton.vue'
import UiEmpty from '@renderer/ui/UiEmpty.vue'
import UiMenu from '@renderer/ui/UiMenu.vue'
import UiMenuItem from '@renderer/ui/UiMenuItem.vue'
import { fullTime } from '../format'
import {
  cancelPull,
  config,
  dialog,
  filtersActive,
  hasMore,
  initCommunity,
  lightbox,
  loadError,
  loadMore,
  loading,
  posts,
  previews,
  pulling,
  pullText,
  quickPull,
  reload,
  resetFilters,
  resetTick,
  select,
  selectedId,
  stats,
  total,
} from '../state'
import PostCard from '../components/PostCard.vue'
import PullDialogs from '../components/PullDialogs.vue'

const body = ref<HTMLElement | null>(null)
const sentinel = ref<HTMLElement | null>(null)
let observer: IntersectionObserver | null = null

// 模块视图每次切进来都会重新挂载；状态留在模块单例里，这里只负责接上滚动加载
onMounted(async () => {
  await initCommunity()
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) loadMore()
  })
  if (sentinel.value) observer.observe(sentinel.value)
})

onBeforeUnmount(() => observer?.disconnect())

// 从头重新加载时把滚动条拨回顶部
watch(resetTick, () => {
  if (body.value) body.value.scrollTop = 0
})

const empty = computed(() => !loading.value && posts.value.length === 0)
const metaText = computed(() => {
  if (filtersActive.value) return '匹配 ' + total.value.toLocaleString('zh-CN') + ' 条动态'
  const last = fullTime(stats.value.lastPullAt)
  return stats.value.posts.toLocaleString('zh-CN') + ' 条动态 · 上次拉取 ' + (last ?? '从未')
})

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
  <div class="module community">
    <div class="module__toolbar">
      <UiButton
        variant="primary"
        :icon="RefreshCw"
        :disabled="pulling"
        label="拉取新动态（F5）"
        @click="quickPull()"
      >
        拉取新动态
      </UiButton>
      <UiMenu align="end">
        <template #trigger="{ trigger }">
          <UiButton v-bind="trigger" :icon="ChevronDown" :disabled="pulling" label="更多拉取方式">
            更多方式
          </UiButton>
        </template>
        <UiMenuItem @select="dialog = 'range'">区间拉取…</UiMenuItem>
        <UiMenuItem @select="dialog = 'full'">全量拉取…</UiMenuItem>
      </UiMenu>

      <div v-if="pulling" class="community__progress" role="status">
        <progress class="community__bar"></progress>
        <span class="community__progress-text">{{ pullText }}</span>
        <UiButton size="sm" :icon="X" @click="cancelPull()">取消</UiButton>
      </div>

      <span class="module__toolbar-spacer"></span>
      <span class="community__meta">{{ metaText }}</span>
    </div>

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

        <PostCard
          v-for="post in posts"
          :key="post.id"
          :post="post"
          :comments="previews[post.id] ?? []"
          :active="post.id === selectedId"
          @select="select(post.id)"
          @preview="lightbox = $event"
        />

        <div ref="sentinel" class="community__sentinel">
          <span v-if="loading">加载中…</span>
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
  </div>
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

.community__meta {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.community__sentinel {
  padding: var(--space-7);
  text-align: center;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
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
