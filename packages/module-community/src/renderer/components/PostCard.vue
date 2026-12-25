<script setup lang="ts">
import { ChevronDown, ChevronUp, Eye, MessageCircle, Share2, ThumbsUp } from '@lucide/vue'
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { service } from '@workbench/shell/data/service'
import { sanitizeHtml } from '@workbench/shell/lib/sanitize-html'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import type { Comment, Post, PostFile, PostMedia } from '@workbench/contracts/types'
import { fileExt, fileType, fileSize, formatCount, relativeTime } from '../format'
import PostAvatar from './PostAvatar.vue'
import PostImages from './PostImages.vue'
import PostText from './PostText.vue'

const props = defineProps<{
  post: Post
  comments: Comment[]
  active: boolean
  /** 正在下载/打开预览的 PDF 地址；模块状态统一管加载态。 */
  pdfLoading: ReadonlySet<string>
}>()

const emit = defineEmits<{ select: []; preview: [url: string]; previewPdf: [file: PostFile] }>()

const data = computed(() => props.post.data)
const rich = computed(() => sanitizeHtml(props.post.data.rich))
/** 富文本里已经内嵌的图片不再进九宫格。 */
const gridImages = computed(() =>
  props.post.data.images.filter((image) => !rich.value.includes(image.url)),
)
const questionImages = computed<PostMedia[]>(() =>
  (props.post.data.question?.images ?? []).map((url) => ({ url, cover: '' })),
)
/** 预览按时间正着读：接口给的是最新的在前。 */
const previewList = computed(() => [...props.comments].reverse())

// ── 长文折叠 ────────────────────────────────────────────
const bodyEl = ref<HTMLElement | null>(null)
const expanded = ref(false)
const canExpand = ref(false)
let observer: ResizeObserver | null = null

/** 正文被最大高度截住时才出现「展开」；展开后不再折叠。 */
function measure(): void {
  const el = bodyEl.value
  if (!el || expanded.value) return
  canExpand.value = el.scrollHeight > el.clientHeight + 4
}

onMounted(async () => {
  await nextTick()
  if (!bodyEl.value) return
  // 图片是懒加载的，正文高度会变，跟着重量
  observer = new ResizeObserver(measure)
  observer.observe(bodyEl.value)
  measure()
})

onBeforeUnmount(() => observer?.disconnect())

function onBodyClick(event: MouseEvent): void {
  const target = event.target as HTMLElement
  const link = target.closest('a')
  if (link) {
    event.preventDefault()
    event.stopPropagation()
    void service.app.openExternal(link.getAttribute('href') ?? '')
    return
  }
  const image = target.closest('img')
  if (image) {
    event.stopPropagation()
    emit('preview', image.getAttribute('src') ?? '')
  }
}

function openFile(url: string): void {
  void service.app.openExternal(url)
}
</script>

<template>
  <article class="post" :class="{ 'is-active': active }" @click="emit('select')">
    <header class="post__head">
      <PostAvatar :name="data.author.name" :avatar="data.author.avatar" />
      <div class="post__who">
        <div class="post__name">
          <span class="post__author">{{ data.author.name }}</span>
          <span v-if="data.author.role" class="post__badge">{{ data.author.role }}</span>
          <span v-if="data.notice" class="post__badge is-notice">公告</span>
          <span v-if="data.chosen" class="post__badge is-chosen">精选</span>
        </div>
        <div class="post__meta">
          <time :datetime="post.createdAt" :title="post.createdAt.slice(0, 16)">
            {{ relativeTime(post.createdAt) }}
          </time>
          <span v-if="data.ipPlace"> · {{ data.ipPlace }}</span>
        </div>
      </div>
    </header>

    <div v-if="data.question" class="post__question">
      <div class="post__question-head">
        <PostAvatar
          size="sm"
          :name="data.question.asker || '问'"
          :avatar="data.question.askerAvatar"
        />
        <span
          ><b>{{ data.question.asker || '社群成员' }}</b> 提问：</span
        >
      </div>
      <div v-if="data.question.title" class="post__question-title">
        <PostText :text="data.question.title" />
      </div>
      <PostText v-if="data.question.text" class="post__question-text" :text="data.question.text" />
      <PostImages :items="questionImages" @preview="emit('preview', $event)" />
    </div>

    <h3 v-if="data.title" class="post__title">{{ data.title }}</h3>

    <div v-if="rich || data.text" ref="bodyEl" class="post__body" :class="{ 'is-open': expanded }">
      <!-- eslint-disable-next-line vue/no-v-html -- 富文本已按白名单净化 -->
      <div v-if="rich" class="rich" @click="onBodyClick" v-html="rich"></div>
      <PostText v-else :text="data.text" />
    </div>
    <button
      v-if="canExpand"
      type="button"
      class="post__expand"
      :aria-expanded="expanded"
      @click.stop="expanded = !expanded"
    >
      {{ expanded ? '收起' : '展开' }}
      <component :is="expanded ? ChevronUp : ChevronDown" aria-hidden="true" />
    </button>

    <PostImages :items="gridImages" @preview="emit('preview', $event)" />

    <video
      v-for="video in data.videos"
      :key="video.url"
      class="post__video"
      :src="video.url"
      :poster="video.cover || undefined"
      controls
      preload="none"
      @click.stop
    ></video>

    <div v-for="audio in data.audios" :key="audio.url" class="post__audio">
      <audio :src="audio.url" controls preload="none" @click.stop></audio>
      <span v-if="audio.name" class="post__audio-name">{{ audio.name }}</span>
    </div>

    <div v-for="file in data.files" :key="file.url" class="post__file-row">
      <button type="button" class="post__file" :title="file.url" @click.stop="openFile(file.url)">
        <span class="post__file-type" :data-ext="fileType(file.name).toLowerCase()">
          {{ fileType(file.name) }}
        </span>
        <span class="post__file-info">
          <span class="post__file-name">{{ file.name }}</span>
          <span class="post__file-sub">
            {{ fileSize(file.size)
            }}<template v-if="file.downloads"> · {{ formatCount(file.downloads) }} 次下载</template>
          </span>
        </span>
      </button>
      <UiIconButton
        v-if="fileExt(file.name) === 'pdf'"
        :icon="Eye"
        label="预览 PDF"
        :title="'预览 ' + file.name"
        size="sm"
        :loading="pdfLoading.has(file.url)"
        @click.stop="emit('previewPdf', file)"
      />
    </div>

    <button
      v-if="previewList.length"
      type="button"
      class="post__comments"
      @click.stop="emit('select')"
    >
      <span v-for="comment in previewList" :key="comment.id" class="post__comment">
        <b>{{ comment.data.author.name }}</b>
        <template v-if="comment.data.replyTo">
          回复 <b>{{ comment.data.replyTo }}</b></template
        >：
        {{ comment.data.text }}
      </span>
      <span v-if="data.commentCount > previewList.length" class="post__comments-more">
        共 {{ formatCount(data.commentCount) }} 条评论
      </span>
    </button>

    <footer class="post__actions">
      <span class="post__action" :title="'点赞 ' + data.likes">
        <ThumbsUp aria-hidden="true" />{{ data.likes ? formatCount(data.likes) : '' }}
      </span>
      <span class="post__action" :title="'评论 ' + data.commentCount">
        <MessageCircle aria-hidden="true" />{{
          data.commentCount ? formatCount(data.commentCount) : ''
        }}
      </span>
      <span class="post__action" :title="'分享 ' + data.shares">
        <Share2 aria-hidden="true" />{{ data.shares ? formatCount(data.shares) : '' }}
      </span>
      <span class="post__views">浏览 {{ formatCount(data.views) }}</span>
    </footer>
  </article>
</template>

<style>
.post {
  padding: var(--post-card-pad);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  background: var(--color-bg-panel);
  color: var(--color-text-primary);
  font-size: var(--text-md);
  line-height: var(--leading-normal);
  user-select: text;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.post:hover {
  border-color: var(--color-border-default);
}

.post.is-active {
  border-color: var(--accent-border);
}

.post__head {
  display: flex;
  align-items: center;
  gap: var(--post-card-gap);
  margin-block-end: var(--post-card-gap);
}

.post__who {
  min-width: 0;
}

.post__name {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-weight: var(--weight-semibold);
}

.post__author {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.post__badge {
  flex: none;
  height: var(--tag-h);
  padding-inline: var(--tag-px);
  border-radius: var(--tag-radius);
  background: var(--tag-slate-soft);
  color: var(--tag-slate-text);
  font-size: var(--tag-font);
  font-weight: var(--weight-medium);
}

.post__badge.is-notice {
  background: var(--tag-red-soft);
  color: var(--tag-red-text);
}

.post__badge.is-chosen {
  background: var(--tag-amber-soft);
  color: var(--tag-amber-text);
}

.post__meta {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.post__question {
  margin-block-end: var(--post-card-gap);
  padding: var(--space-5) var(--space-6);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
}

.post__question-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.post__question-title {
  margin-block-start: var(--space-4);
  font-weight: var(--weight-semibold);
}

.post__question-text {
  color: var(--color-text-secondary);
}

.post__question .post-images {
  margin-block-start: var(--space-4);
}

.post__title {
  margin-block: 0 var(--space-4);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.post__body {
  max-height: var(--post-body-max);
  overflow: hidden;
}

.post__body.is-open {
  max-height: none;
}

.post__expand,
.post__comments-more {
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent-text);
  font-size: var(--text-sm);
  cursor: pointer;
}

.post__expand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-block-start: var(--space-3);
}

.post__expand svg {
  width: 14px;
  height: 14px;
}

.post .post-images,
.post__video,
.post__audio,
.post__file-row {
  margin-block-start: var(--post-card-gap);
}

.post__file-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.post__video {
  display: block;
  width: 100%;
  max-height: var(--post-thumb-max);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
}

.post__audio {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  font-size: var(--text-sm);
}

.post__audio audio {
  width: 100%;
  min-width: 0;
  height: var(--control-h);
}

.post__audio-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--color-text-secondary);
}

.post__file {
  display: flex;
  align-items: center;
  flex: 1;
  gap: var(--space-5);
  min-width: 0;
  padding: var(--space-4) var(--space-5);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-raised);
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.post__file:hover {
  border-color: var(--color-border-default);
  background: var(--color-bg-hover);
}

.post__file-type {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--post-file-badge);
  height: var(--post-file-badge);
  border-radius: var(--radius-sm);
  background: var(--tag-blue-soft);
  color: var(--tag-blue-text);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
}

.post__file-type[data-ext='pdf'] {
  background: var(--tag-red-soft);
  color: var(--tag-red-text);
}

.post__file-type[data-ext='doc'],
.post__file-type[data-ext='xls'],
.post__file-type[data-ext='ppt'] {
  background: var(--tag-green-soft);
  color: var(--tag-green-text);
}

.post__file-info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.post__file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.post__file-sub {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.post__comments {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  margin-block-start: var(--post-card-gap);
  padding: var(--space-4) var(--space-5);
  border: 0;
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  color: var(--color-text-secondary);
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.post__comments:hover {
  background: var(--color-bg-hover);
}

.post__comment {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}

.post__comment b {
  color: var(--color-text-primary);
  font-weight: var(--weight-medium);
}

.post__comments-more {
  align-self: flex-start;
}

.post__actions {
  display: flex;
  align-items: center;
  gap: var(--space-8);
  margin-block-start: var(--post-card-gap);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.post__action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-variant-numeric: tabular-nums;
}

.post__action svg {
  width: 14px;
  height: 14px;
}

.post__views {
  margin-inline-start: auto;
  color: var(--color-text-tertiary);
}

/* 富文本正文：保留表格、标题、列表、对齐；颜色不保留 */
.rich {
  overflow-wrap: anywhere;
}

.rich img,
.rich video {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: var(--radius-sm);
  cursor: zoom-in;
}

.rich table {
  display: block;
  max-width: 100%;
  margin-block: var(--space-5);
  overflow-x: auto;
  border-collapse: collapse;
  font-size: var(--text-sm);
}

.rich th,
.rich td {
  padding: var(--space-3) var(--space-5);
  border: var(--hairline) solid var(--color-border-default);
  text-align: start;
}

.rich th {
  background: var(--color-bg-sunken);
  font-weight: var(--weight-semibold);
}

.rich h1,
.rich h2,
.rich h3,
.rich h4,
.rich h5,
.rich h6 {
  margin-block: var(--space-7) var(--space-4);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
}

.rich blockquote {
  margin-block: var(--space-5);
  padding: var(--space-4) var(--space-6);
  border-inline-start: 2px solid var(--accent-border);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
}

.rich ul,
.rich ol {
  margin-block: var(--space-4);
  padding-inline-start: var(--space-8);
}

.rich ul {
  list-style: disc;
}

.rich ol {
  list-style: decimal;
}

.rich pre {
  margin-block: var(--space-5);
  padding: var(--space-5);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  overflow-x: auto;
}

.rich hr {
  margin-block: var(--space-6);
  border: 0;
  border-block-start: var(--hairline) solid var(--color-border-default);
}
</style>
