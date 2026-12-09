<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { FileText, Tag as TagIcon } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import { docsUpdatedPerDay, recentDays } from '@renderer/data/selectors'
import { endOfWeek, startOfWeek, today } from '@renderer/lib/date'
import UiTag from '@renderer/ui/UiTag.vue'
import { manifestById } from '@renderer/shell/registry'
import OverviewCard from '../components/OverviewCard.vue'
import RecentDocs from '../components/RecentDocs.vue'
import StatStrip from '../components/StatStrip.vue'
import TrendChart from '../components/TrendChart.vue'

const router = useRouter()

const days = computed(() => recentDays(14))
const updated = computed(() => docsUpdatedPerDay(days.value))
const updatedTotal = computed(() => updated.value.reduce((sum, value) => sum + value, 0))

const tagStats = computed(() =>
  entities.tags.value
    .map((tag) => ({
      tag,
      count: entities.documents.value.filter((doc) => doc.tagIds.includes(tag.id)).length,
    }))
    .sort((a, b) => b.count - a.count),
)

const recentDocs = computed(() =>
  entities.documents.value
    .filter((doc) => doc.kind === 'doc')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 8),
)

const weekLabel = computed(() => {
  const start = startOfWeek(today()).slice(5)
  const end = endOfWeek(today()).slice(5)
  return '本周 ' + start + ' — ' + end
})

function openDoc(id: string): void {
  manifestById.get('docs')?.reveal?.('doc', id)
}
</script>

<template>
  <div class="module overview">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">概览</h1>
      <span class="module__toolbar-spacer"></span>
      <span class="overview__week">{{ weekLabel }}</span>
    </div>

    <div class="module__body overview__body">
      <StatStrip />

      <div class="overview__grid">
        <OverviewCard
          class="overview__span-2"
          title="文档更新趋势"
          :hint="'近 14 天更新 ' + updatedTotal + ' 篇'"
        >
          <TrendChart :days="days" :values="updated" />
        </OverviewCard>

        <OverviewCard title="标签" :hint="tagStats.length + ' 个'" :icon="TagIcon">
          <ul class="ov-tags">
            <li v-for="item in tagStats" :key="item.tag.id" class="ov-tags__row">
              <UiTag :color="item.tag.color">{{ item.tag.name }}</UiTag>
              <span class="ov-tags__count">{{ item.count }} 篇</span>
            </li>
            <li v-if="tagStats.length === 0" class="ov-tags__empty">还没有标签</li>
          </ul>
        </OverviewCard>

        <OverviewCard
          title="最近更新"
          :hint="recentDocs.length + ' 篇文档'"
          :icon="FileText"
          action-label="前往文档"
          @action="router.push('/docs')"
        >
          <RecentDocs :docs="recentDocs" @open="openDoc" />
        </OverviewCard>
      </div>
    </div>
  </div>
</template>

<style>
.overview__body {
  padding: var(--page-pad);
}

.overview__week {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.overview__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--panel-gap);
  margin-block-start: var(--panel-gap);
}

.overview__span-2 {
  grid-column: span 2;
}

.ov-tags {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.ov-tags__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 28px;
}

.ov-tags__count {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.ov-tags__empty {
  padding: var(--space-6) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}
</style>
