<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { CalendarClock, FileText } from '@lucide/vue'
import { entities, me } from '@renderer/data/entities'
import {
  activeProjects,
  completedPerDay,
  dueThisWeek,
  overdueTasks,
  recentDays,
} from '@renderer/data/selectors'
import { endOfWeek, startOfWeek, today } from '@renderer/lib/date'
import { manifestById } from '@renderer/shell/registry'
import OverviewCard from '../components/OverviewCard.vue'
import ProjectProgress from '../components/ProjectProgress.vue'
import RecentDocs from '../components/RecentDocs.vue'
import StatStrip from '../components/StatStrip.vue'
import StatusDonut from '../components/StatusDonut.vue'
import TaskList from '../components/TaskList.vue'
import TrendChart from '../components/TrendChart.vue'
import { overviewView } from '../state'

const router = useRouter()
const scope = computed<'all' | 'mine'>(() => (overviewView.value === 'mine' ? 'mine' : 'all'))
const mineId = computed(() => (scope.value === 'mine' ? (me.value?.id ?? null) : null))

const days = computed(() => recentDays(14))
const completed = computed(() => completedPerDay(days.value, mineId.value))
const completedTotal = computed(() => completed.value.reduce((sum, value) => sum + value, 0))

const due = computed(() => {
  const end = endOfWeek(today())
  return dueThisWeek.value
    .filter((task) => mineId.value === null || task.assigneeId === mineId.value)
    .filter((task) => (task.dueDate ?? '') <= end)
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
})

const overdue = computed(() =>
  overdueTasks.value.filter((task) => mineId.value === null || task.assigneeId === mineId.value),
)

const projects = computed(() =>
  activeProjects.value.filter(
    (project) => mineId.value === null || project.ownerId === mineId.value,
  ),
)

const recentDocs = computed(() =>
  entities.documents.value
    .filter((doc) => doc.kind === 'doc')
    .filter((doc) => mineId.value === null || doc.authorId === mineId.value)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5),
)

const weekLabel = computed(() => {
  const start = startOfWeek(today()).slice(5)
  const end = endOfWeek(today()).slice(5)
  return '本周 ' + start + ' — ' + end
})

const title = computed(() => {
  if (overviewView.value === 'mine') return '我的任务'
  if (overviewView.value === 'projects') return '项目进度'
  return '概览'
})

function openTask(id: string): void {
  void router.push('/tasks')
  manifestById.get('tasks')?.reveal?.('task', id)
}

function openDoc(id: string): void {
  void router.push('/docs')
  manifestById.get('docs')?.reveal?.('doc', id)
}

function openProject(id: string): void {
  void router.push('/projects')
  manifestById.get('projects')?.reveal?.('project', id)
}
</script>

<template>
  <div class="module overview">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">{{ title }}</h1>
      <span class="module__toolbar-spacer"></span>
      <span class="overview__week">{{ weekLabel }}</span>
    </div>

    <div class="module__body overview__body">
      <StatStrip :scope="scope" />

      <div class="overview__grid">
        <OverviewCard
          class="overview__span-2"
          title="任务完成趋势"
          :hint="'近 14 天完成 ' + completedTotal + ' 条'"
        >
          <TrendChart :days="days" :values="completed" />
        </OverviewCard>

        <OverviewCard title="任务状态" :hint="'共 ' + entities.tasks.value.length + ' 条'">
          <StatusDonut :scope="scope" />
        </OverviewCard>

        <OverviewCard
          class="overview__span-2"
          title="项目进度"
          :hint="projects.length + ' 个进行中项目'"
        >
          <ProjectProgress
            :projects="projects"
            :detailed="overviewView === 'projects'"
            @open="openProject"
          />
        </OverviewCard>

        <OverviewCard
          title="本周到期"
          :hint="due.length + ' 条'"
          :icon="CalendarClock"
          action-label="前往任务"
          @action="router.push('/tasks')"
        >
          <TaskList :tasks="due" empty="本周没有到期的任务" @open="openTask" />
        </OverviewCard>

        <OverviewCard
          v-if="overdue.length > 0"
          title="已逾期"
          :hint="overdue.length + ' 条'"
          tone="danger"
        >
          <TaskList
            :tasks="overdue.slice(0, 6)"
            empty="没有逾期任务"
            show-overdue
            @open="openTask"
          />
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
</style>
