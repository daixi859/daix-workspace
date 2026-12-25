<script setup lang="ts">
import { computed } from 'vue'
import { service } from '@workbench/shell/data/service'
import { renderMarkdown } from '../markdown'

const props = defineProps<{ source: string }>()
const html = computed(() => renderMarkdown(props.source))

function onClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null
  const anchor = target?.closest('a')
  if (!anchor) return
  const href = anchor.getAttribute('href') ?? ''
  if (!href || href.startsWith('#')) return
  event.preventDefault()
  if (href.startsWith('https://')) void service.app.openExternal(href)
}
</script>

<template>
  <article class="markdown" @click="onClick" v-html="html"></article>
</template>

<style>
.markdown {
  max-width: 72ch;
  color: var(--color-text-primary);
  font-size: var(--text-md);
  line-height: var(--leading-relaxed);
  user-select: text;
}

.markdown > :first-child {
  margin-block-start: 0;
}

.markdown h1 {
  margin-block: 0 var(--space-6);
  font-size: var(--text-2xl);
  font-weight: var(--weight-semibold);
  letter-spacing: -0.01em;
}

.markdown h2 {
  margin-block: var(--space-9) var(--space-4);
  padding-block-end: var(--space-3);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
}

.markdown h3 {
  margin-block: var(--space-7) var(--space-3);
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.markdown h4 {
  margin-block: var(--space-6) var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

.markdown p {
  margin-block: 0 var(--space-5);
}

.markdown ul,
.markdown ol {
  margin-block: 0 var(--space-5);
  padding-inline-start: var(--space-8);
}

.markdown ul {
  list-style: disc;
}

.markdown ol {
  list-style: decimal;
}

.markdown li {
  margin-block-end: var(--space-2);
}

.markdown li::marker {
  color: var(--color-text-tertiary);
}

.markdown blockquote {
  margin: var(--space-5) 0;
  padding: var(--space-4) var(--space-6);
  border-inline-start: 2px solid var(--accent-border);
  background: var(--color-bg-raised);
  color: var(--color-text-secondary);
}

.markdown code {
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  background: var(--color-bg-sunken);
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 0.92em;
}

.markdown pre {
  margin-block: 0 var(--space-6);
  padding: var(--space-5) var(--space-6);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  overflow: auto;
}

.markdown pre code {
  padding: 0;
  background: none;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
}

.markdown table {
  width: 100%;
  margin-block: 0 var(--space-6);
  border-collapse: collapse;
  font-size: var(--text-sm);
}

.markdown th,
.markdown td {
  padding: var(--space-3) var(--space-4);
  border: var(--hairline) solid var(--color-border-subtle);
  text-align: start;
}

.markdown th {
  background: var(--color-bg-raised);
  font-weight: var(--weight-medium);
}

.markdown hr {
  margin-block: var(--space-8);
  border: 0;
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.markdown a {
  color: var(--accent-text);
}

.markdown strong {
  font-weight: var(--weight-semibold);
}
</style>
