<script setup lang="ts">
/** 模块侧边栏：搜索 + 分部折叠 + 页面行。只读注册表，不改任何状态。 */
import { computed, ref, watch } from 'vue'
import { Beaker, ChevronRight, Search } from '@lucide/vue'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import { groupByPart, searchPages } from '../book/model'
import { bookPages, bookParts } from '../book/registry'

const props = defineProps<{ current: string; labCount: number }>()
const emit = defineEmits<{ select: [slug: string]; lab: [] }>()

const query = ref('')
const expanded = ref<Record<string, boolean>>({})

const matches = computed(() => searchPages(bookPages, query.value))
const searching = computed(() => query.value.trim().length > 0)
const groups = computed(() =>
  groupByPart(bookPages, bookParts, searching.value ? matches.value : null),
)
const currentPage = computed(() => bookPages.find((page) => page.slug === props.current))

function isOpen(id: string): boolean {
  return expanded.value[id] === true
}

function toggle(id: string): void {
  expanded.value = { ...expanded.value, [id]: !isOpen(id) }
}

watch(
  () => props.current,
  () => {
    const partId = currentPage.value?.partId
    if (partId) expanded.value = { ...expanded.value, [partId]: true }
  },
  { immediate: true },
)
</script>

<template>
  <div class="book-sidebar">
    <div class="book-sidebar__tools">
      <UiInput
        v-model="query"
        type="search"
        placeholder="搜索标题或正文"
        label="搜索译文"
        @escape="query = ''"
      >
        <template #prefix><Search /></template>
      </UiInput>
    </div>
    <button type="button" class="book-sidebar__lab" @click="emit('lab')">
      <Beaker class="book-sidebar__lab-icon" aria-hidden="true" />
      <span class="book-sidebar__lab-title">交互实验</span>
      <span class="book-sidebar__lab-count">{{ props.labCount }}</span>
    </button>
    <p class="book-sidebar__hint">
      {{ searching ? '找到 ' + matches.length + ' 篇' : bookPages.length + ' 篇 · ' + bookParts.length + ' 个分部' }}
    </p>

    <nav class="book-sidebar__list" aria-label="译文目录">
      <div v-for="group in groups" :key="group.part.id" class="book-part">
        <button
          type="button"
          class="book-part__head"
          :aria-expanded="isOpen(group.part.id) || searching"
          @click="toggle(group.part.id)"
        >
          <ChevronRight
            class="book-part__chevron"
            :class="{ 'is-open': isOpen(group.part.id) || searching }"
            aria-hidden="true"
          />
          <span class="book-part__title">{{ group.part.title }}</span>
          <span class="book-part__count">{{ group.pages.length }}</span>
        </button>
        <ul v-show="isOpen(group.part.id) || searching" class="book-part__pages">
          <li v-for="page in group.pages" :key="page.slug">
            <button
              type="button"
              class="book-nav-row"
              :class="{ 'is-active': page.slug === current }"
              :title="page.title"
              @click="emit('select', page.slug)"
            >
              <span class="book-nav-row__number">{{ page.number }}</span>
              <span class="book-nav-row__title">{{ page.title }}</span>
            </button>
          </li>
        </ul>
      </div>
      <p v-if="searching && matches.length === 0" class="book-sidebar__empty">
        没有匹配的页面，换个词试试。
      </p>
    </nav>
  </div>
</template>

<style>
.book-sidebar {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-height: 0;
  padding: var(--space-6) var(--space-7) var(--space-8);
}

.book-sidebar__tools {
  flex: none;
}

.book-sidebar__lab {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--row-h);
  padding: 4px var(--space-2);
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-sm);
  background: var(--color-bg-panel);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.book-sidebar__lab:hover {
  border-color: var(--color-border-default);
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.book-sidebar__lab-icon {
  flex: none;
  width: 13px;
  height: 13px;
  color: var(--accent-text);
}

.book-sidebar__lab-title {
  flex: 1;
  text-align: start;
}

.book-sidebar__lab-count {
  color: var(--color-text-tertiary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
}

.book-sidebar__hint {
  flex: none;
  padding-inline: var(--space-2);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.book-sidebar__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-height: 0;
  overflow-y: auto;
}

.book-sidebar__empty {
  padding: var(--space-6) var(--space-3);
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  line-height: var(--leading-relaxed);
}

.book-part__head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: var(--row-h);
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  text-align: start;
}

.book-part__head:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.book-part__chevron {
  flex: none;
  width: 12px;
  height: 12px;
  transition: transform var(--duration-fast) var(--ease-out);
}

.book-part__chevron.is-open {
  transform: rotate(90deg);
}

.book-part__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-part__count {
  color: var(--color-text-tertiary);
  font-variant-numeric: tabular-nums;
  font-weight: var(--weight-medium);
}

.book-part__pages {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin: 1px 0 var(--space-3);
  padding: 0;
  list-style: none;
}

.book-nav-row {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  width: 100%;
  min-height: 30px;
  padding: 4px var(--space-2) 4px var(--space-6);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  text-align: start;
}

.book-nav-row:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.book-nav-row.is-active {
  background: var(--color-bg-selected);
  color: var(--color-text-primary);
}

.book-nav-row__number {
  flex: none;
  min-width: 2.4em;
  color: var(--color-text-tertiary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.book-nav-row.is-active .book-nav-row__number {
  color: var(--accent-text);
}

.book-nav-row__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
