<script setup lang="ts">
/**
 * 交互实验模块页：左侧 28 个实验，中间是 2dgd-study 的 React 章节（影子 DOM），
 * 右侧给出对应译文与原书章节。实验页与译文页互相跳转。
 */
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { ExternalLink } from '@lucide/vue'
import { service } from '@workbench/shell/data/service'
import { navigate } from '@workbench/shell/shell/navigate'
import Content from '@workbench/shell/shell/components/Content.vue'
import UiButton from '@workbench/shell/ui/UiButton.vue'
import type { StatusItem } from '@workbench/shell/shell/types'
import { bookPages } from '../book/registry'
import { demoPages } from '../demos/registry'
import LabSidebar from '../components/LabSidebar.vue'
import ReactDemo from '../components/ReactDemo.vue'

const route = useRoute()
const index = computed(() => {
  const slug = typeof route.params.slug === 'string' ? route.params.slug : ''
  return Math.max(0, demoPages.findIndex((demo) => demo.slug === slug))
})
const demo = computed(() => demoPages[index.value] ?? demoPages[0])
const bookPage = computed(() =>
  demo.value.source
    ? bookPages.find((page) => page.sourcePath === demo.value.source?.path)
    : undefined,
)
const prev = computed(() => demoPages[index.value - 1] ?? null)
const next = computed(() => demoPages[index.value + 1] ?? null)

const status = computed<StatusItem[]>(() => [
  { text: '第 ' + demo.value.number + ' 章', tone: 'muted' },
  { text: '实验 ' + (index.value + 1) + ' / ' + demoPages.length },
  { text: bookPage.value ? '对应译文 ' + bookPage.value.number : '工作区扩展' },
])

function select(slug: string): void {
  navigate('/2dgd/lab/' + slug)
}

function openOriginal(): void {
  const url = demo.value.source?.url
  if (url) void service.app.openExternal(url)
}
</script>

<template>
  <Content :status="status" :inspector="false">
    <template #toolbar>
      <span class="lab-crumbs">
        <span class="lab-crumbs__section">交互实验</span>
        <span class="lab-crumbs__sep" aria-hidden="true">/</span>
        <span class="lab-crumbs__current">{{ demo.navTitle }}</span>
      </span>
      <UiButton
        v-if="demo.source"
        class="lab-source"
        variant="ghost"
        size="sm"
        :icon="ExternalLink"
        @click="openOriginal"
      >
        原文章节
      </UiButton>
    </template>

    <template #sidebar>
      <LabSidebar
        :current="demo.slug"
        @select="select"
        @book="navigate('/2dgd/index')"
      />
    </template>

    <div class="lab-view">
      <div :key="demo.slug" class="lab-scroll">
        <ReactDemo :chapter="demo" :book-slug="bookPage?.slug" />

        <footer class="lab-pager">
          <button
            v-if="prev"
            type="button"
            class="lab-pager__link is-prev"
            @click="select(prev.slug)"
          >
            <span class="lab-pager__kicker">上一个实验 · {{ prev.number }}</span>
            <span class="lab-pager__title">← {{ prev.navTitle }}</span>
          </button>
          <button
            v-if="next"
            type="button"
            class="lab-pager__link is-next"
            @click="select(next.slug)"
          >
            <span class="lab-pager__kicker">下一个实验 · {{ next.number }}</span>
            <span class="lab-pager__title">{{ next.navTitle }} →</span>
          </button>
          <button v-else type="button" class="lab-pager__link is-next" @click="navigate('/2dgd/index')">
            <span class="lab-pager__kicker">实验做完了</span>
            <span class="lab-pager__title">回到译文目录 →</span>
          </button>
        </footer>
      </div>
    </div>
  </Content>
</template>

<style>
.lab-view {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.lab-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-7) var(--page-pad) var(--space-12);
  scrollbar-gutter: stable;
}

.lab-scroll > .demo-host {
  max-width: 1120px;
  margin-inline: auto;
}

.lab-source {
  margin-inline-start: auto;
}

.lab-crumbs {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  min-width: 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.lab-crumbs__sep {
  color: var(--color-border-default);
}

.lab-crumbs__current {
  overflow: hidden;
  color: var(--color-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lab-pager {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
  max-width: 1120px;
  margin: var(--space-6) auto 0;
  padding-block-start: var(--space-6);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
}

.lab-pager__link {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4) var(--space-5);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-md);
  background: var(--color-bg-panel);
  text-align: start;
}

.lab-pager__link:hover {
  border-color: var(--color-border-default);
  background: var(--color-bg-hover);
}

.lab-pager__link.is-next {
  grid-column: 2;
  text-align: end;
}

.lab-pager__kicker {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.lab-pager__title {
  color: var(--color-text-primary);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}
</style>
