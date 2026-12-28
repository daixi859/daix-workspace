<script setup lang="ts">
/** 主内容区：一篇译文（页眉、正文、上一篇/下一篇）。正文 HTML 由 markdown.ts 生成。 */
import { ExternalLink } from '@lucide/vue'
import type { BookPage } from '../book/model'

const props = withDefaults(
  defineProps<{
    page: BookPage
    html: string
    prev: BookPage | null
    next: BookPage | null
    sourceUrl?: string
    index?: boolean
    lab?: { slug: string; number: string; navTitle: string } | null
  }>(),
  { sourceUrl: '', index: false, lab: null },
)

const emit = defineEmits<{ select: [slug: string]; lab: [slug: string] }>()
</script>

<template>
  <div class="book-scroll">
    <article class="book-sheet">
      <header v-if="!props.index" class="book-head">
        <p class="book-head__part">{{ props.page.partTitle }}</p>
        <h1 class="book-head__title">{{ props.page.title }}</h1>
        <p class="book-head__meta">
          <span>{{ props.page.number }}</span>
          <span class="book-head__dot" aria-hidden="true">·</span>
          <span>约 {{ props.page.minutes }} 分钟</span>
          <button
            v-if="props.lab"
            type="button"
            class="book-head__source"
            :title="'打开配套交互实验：第 ' + props.lab.number + ' 章 ' + props.lab.navTitle"
            @click="emit('lab', props.lab.slug)"
          >
            配套实验 →
          </button>
          <button
            v-if="props.sourceUrl"
            type="button"
            class="book-head__source"
            title="在系统浏览器里打开英文原文"
            @click="emit('source')"
          >
            英文原文
            <ExternalLink aria-hidden="true" />
          </button>
        </p>
      </header>

      <div
        class="book-body"
        :class="{ 'book-body--page': !props.index }"
        v-html="props.html"
      ></div>

      <footer class="book-pager">
        <button
          v-if="props.prev"
          type="button"
          class="book-pager__link is-prev"
          @click="emit('select', props.prev.slug)"
        >
          <span class="book-pager__kicker">上一篇 · {{ props.prev.number }}</span>
          <span class="book-pager__title">← {{ props.prev.title }}</span>
        </button>
        <button
          v-if="props.next"
          type="button"
          class="book-pager__link is-next"
          @click="emit('select', props.next.slug)"
        >
          <span class="book-pager__kicker">下一篇 · {{ props.next.number }}</span>
          <span class="book-pager__title">{{ props.next.title }} →</span>
        </button>
        <button
          v-else
          type="button"
          class="book-pager__link is-next"
          @click="emit('select', 'index')"
        >
          <span class="book-pager__kicker">读完了</span>
          <span class="book-pager__title">回到全书目录 →</span>
        </button>
      </footer>
    </article>
  </div>
</template>

<style>
.book-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-9) var(--page-pad) var(--space-12);
  scrollbar-gutter: stable;
}

.book-sheet {
  max-width: var(--book-reading-w);
  margin-inline: auto;
  color: var(--color-text-primary);
  font-size: var(--text-md);
  line-height: var(--leading-relaxed);
  user-select: text;
}

.book-head {
  padding-block-end: var(--space-7);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.book-head__part {
  margin: 0 0 var(--space-3);
  color: var(--accent-text);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  letter-spacing: 0.02em;
}

.book-head__title {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  letter-spacing: -0.015em;
  line-height: var(--leading-tight);
}

.book-head__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  margin: var(--space-4) 0 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.book-head__dot {
  color: var(--color-border-default);
}

.book-head__source {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-start: var(--space-1);
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent-text);
  font-size: var(--text-xs);
}

.book-head__source svg {
  width: 11px;
  height: 11px;
}

.book-head__source:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.book-body {
  padding-block-start: var(--space-7);
}

/* 译文正文自带一级标题；阅读页已有页眉，隐藏正文里那份 */
.book-body--page > h1 {
  display: none;
}

.book-body > :first-child {
  margin-block-start: 0;
}

.book-body h1 {
  margin-block: 0 var(--space-6);
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  letter-spacing: -0.01em;
  line-height: var(--leading-tight);
}

.book-body h2 {
  margin-block: var(--space-10) var(--space-4);
  padding-block-end: var(--space-3);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  font-size: var(--text-xl);
  font-weight: var(--weight-semibold);
  letter-spacing: -0.01em;
  scroll-margin-block-start: var(--space-6);
}

.book-body h3 {
  margin-block: var(--space-8) var(--space-3);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  scroll-margin-block-start: var(--space-6);
}

.book-body h4 {
  margin-block: var(--space-6) var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.book-body h5,
.book-body h6 {
  margin-block: var(--space-5) var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

.book-body p {
  margin-block: 0 var(--space-5);
}

.book-body ul,
.book-body ol {
  margin-block: 0 var(--space-5);
  padding-inline-start: var(--space-8);
}

.book-body ul {
  list-style: disc;
}

.book-body ol {
  list-style: decimal;
}

.book-body li {
  margin-block-end: var(--space-2);
}

.book-body li::marker {
  color: var(--color-text-tertiary);
}

.book-body li > p {
  margin-block-end: var(--space-2);
}

.book-body blockquote {
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-6);
  border-inline-start: 2px solid var(--accent-border);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
}

.book-body blockquote > :last-child {
  margin-block-end: 0;
}

.book-body blockquote strong {
  color: var(--color-text-primary);
}

.book-body code {
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  background: var(--color-bg-sunken);
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 0.92em;
  word-break: break-word;
}

.book-body pre {
  max-height: var(--book-code-max-h);
  margin-block: 0 var(--space-4);
  padding: var(--space-5) var(--space-6);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  overflow: auto;
  tab-size: 2;
}

.book-body pre code {
  padding: 0;
  background: none;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  word-break: normal;
  white-space: pre;
}

.book-body p.book-caption {
  margin-block: calc(-1 * var(--space-2)) var(--space-6);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.book-body p.book-caption em {
  font-style: normal;
}

.book-table {
  margin-block: var(--space-5) var(--space-6);
  overflow-x: auto;
}

.book-body table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.book-body th,
.book-body td {
  padding: var(--space-3) var(--space-4);
  border: var(--hairline) solid var(--color-border-subtle);
  text-align: start;
  vertical-align: top;
}

.book-body th {
  background: var(--color-bg-raised);
  font-weight: var(--weight-semibold);
}

.book-body img.book-image {
  display: block;
  box-sizing: border-box;
  max-width: 100%;
  max-height: var(--book-figure-max-h);
  margin: var(--space-6) auto;
  padding: var(--book-figure-pad);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--book-figure-bg);
  object-fit: contain;
}

.book-body hr {
  margin-block: var(--space-9);
  border: 0;
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.book-body a {
  color: var(--accent-text);
  text-decoration-color: color-mix(in oklab, var(--accent-text) 45%, transparent);
  text-underline-offset: 2px;
}

.book-body strong {
  font-weight: var(--weight-semibold);
}

.book-body sup,
.book-body sub {
  font-size: 0.75em;
}

.book-math-block {
  margin-block: var(--space-5);
  overflow-x: auto;
  overflow-y: hidden;
}

.book-math-block .katex-display {
  margin: 0;
}

.book-body .katex {
  font-size: 1.02em;
}

.book-pager {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
  margin-block-start: var(--space-10);
  padding-block-start: var(--space-6);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.book-pager__link {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-5);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-panel);
  text-align: start;
}

.book-pager__link:hover {
  border-color: var(--color-border-default);
  background: var(--color-bg-hover);
}

.book-pager__link.is-next {
  grid-column: 2;
  text-align: end;
}

.book-pager__kicker {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.book-pager__title {
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  line-height: var(--leading-normal);
}
</style>
