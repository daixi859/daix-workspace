<script setup lang="ts">
/**
 * 2D 游戏开发模块的主视图：左侧译文目录，中间阅读页，右侧本篇目录。
 * 译文与插图是只读内容，不写数据服务；跨页跳转走模块路由 /2dgd/<slug>。
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { service } from '@workbench/shell/data/service'
import { navigate } from '@workbench/shell/shell/navigate'
import Content from '@workbench/shell/shell/components/Content.vue'
import type { StatusItem } from '@workbench/shell/shell/types'
import { findPage, neighbours, originalUrl, positionOf } from '../book/model'
import { BOOK_ROUTE_PREFIX, renderBook } from '../book/markdown'
import { book, bookIndex, bookPages, bookParts } from '../book/registry'
import { demoPages } from '../demos/registry'
import BookArticle from '../components/BookArticle.vue'
import BookSidebar from '../components/BookSidebar.vue'
import BookToc from '../components/BookToc.vue'

const route = useRoute()
const slug = computed(() => {
  const value = route.params.slug
  return typeof value === 'string' && value ? value : 'index'
})
const page = computed(() => findPage(book, slug.value) ?? bookIndex)
const rendered = computed(() => renderBook(page.value.body))
const nav = computed(() => neighbours(book, page.value.slug))
const sourceUrl = computed(() => originalUrl(page.value.sourcePath))
const isIndex = computed(() => page.value.slug === 'index')
const labDemo = computed(() =>
  demoPages.find((demo) => demo.source?.path === page.value.sourcePath) ?? null,
)

const status = computed<StatusItem[]>(() => {
  if (isIndex.value) {
    return [
      { text: bookParts.length + ' 个分部', tone: 'muted' },
      { text: bookPages.length + ' 篇' },
    ]
  }
  const position = positionOf(bookPages, page.value.slug)
  return [
    { text: page.value.partTitle, tone: 'muted' },
    { text: '第 ' + (position + 1) + ' / ' + bookPages.length + ' 篇' },
    { text: '约 ' + page.value.minutes + ' 分钟' },
  ]
})

function select(target: string): void {
  navigate(BOOK_ROUTE_PREFIX + target)
}

function openLab(slug?: string): void {
  const target = slug ?? labDemo.value?.slug ?? demoPages[0]?.slug
  if (target) navigate('/2dgd/lab/' + target)
}

function openSource(): void {
  if (sourceUrl.value) void service.app.openExternal(sourceUrl.value)
}

function jump(id: string): void {
  document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

/** 正文里的链接：站内跳走路由，站外交给系统浏览器（和文档预览一致）。 */
function onArticleClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  const anchor = target?.closest('a')
  if (!anchor) return
  const href = anchor.getAttribute('href') ?? ''
  if (href.startsWith('#' + BOOK_ROUTE_PREFIX)) {
    event.preventDefault()
    select(href.slice(1 + BOOK_ROUTE_PREFIX.length))
    return
  }
  if (href.startsWith('https://') || href.startsWith('http://')) {
    event.preventDefault()
    void service.app.openExternal(href)
  }
}
</script>

<template>
  <Content
    :status="status"
    inspector-title="本篇目录"
    :inspector="rendered.headings.length > 0"
  >
    <template #toolbar>
      <span class="book-crumbs">
        <span class="book-crumbs__part">{{ page.partTitle }}</span>
        <span v-if="!isIndex" class="book-crumbs__sep" aria-hidden="true">/</span>
        <span v-if="!isIndex" class="book-crumbs__current">{{ page.title }}</span>
      </span>
    </template>

    <template #sidebar>
      <BookSidebar
        :current="page.slug"
        :lab-count="demoPages.length"
        @select="select"
        @lab="openLab()"
      />
    </template>

    <template #inspector>
      <BookToc :headings="rendered.headings" @jump="jump" />
    </template>

    <div class="book-view" @click="onArticleClick">
      <BookArticle
        :key="page.slug"
        :page="page"
        :html="rendered.html"
        :prev="nav.prev"
        :next="nav.next"
        :source-url="sourceUrl"
        :index="isIndex"
        :lab="labDemo"
        @select="select"
        @source="openSource"
        @lab="openLab"
      />
    </div>
  </Content>
</template>

<style>
.book-view {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.book-crumbs {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  min-width: 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.book-crumbs__part {
  flex: none;
}

.book-crumbs__sep {
  color: var(--color-border-default);
}

.book-crumbs__current {
  overflow: hidden;
  color: var(--color-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
