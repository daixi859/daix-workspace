<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import UiButton from '@renderer/ui/UiButton.vue'
import {
  activeViewId,
  countForProject,
  countForTag,
  countForView,
  createOpen,
  projectFilter,
  selectedId,
  tagFilter,
} from '../state'

const views = computed(() => [...entities.taskViews.value].sort((a, b) => a.order - b.order))
const projects = computed(() => entities.projects.value)
const tags = computed(() => entities.tags.value)

function pickView(id: string): void {
  activeViewId.value = id
  projectFilter.value = null
  tagFilter.value = null
  selectedId.value = null
}

function pickProject(id: string): void {
  projectFilter.value = projectFilter.value === id ? null : id
  selectedId.value = null
}

function pickTag(id: string): void {
  tagFilter.value = tagFilter.value === id ? null : id
  selectedId.value = null
}
</script>

<template>
  <div class="tasks-sidebar">
    <div class="sidebar-section">
      <UiButton
        class="tasks-sidebar__new"
        variant="secondary"
        size="sm"
        :icon="Plus"
        @click="createOpen = true"
      >
        新建任务
      </UiButton>
    </div>

    <div class="sidebar-section">
      <p class="sidebar-section__title">视图</p>
      <button
        v-for="view in views"
        :key="view.id"
        type="button"
        class="sidebar-item"
        :class="{ 'is-active': activeViewId === view.id }"
        @click="pickView(view.id)"
      >
        <span class="sidebar-item__label">{{ view.name }}</span>
        <span class="sidebar-item__count">{{ countForView(view) }}</span>
      </button>
    </div>

    <div class="sidebar-section">
      <p class="sidebar-section__title">项目</p>
      <button
        v-for="project in projects"
        :key="project.id"
        type="button"
        class="sidebar-item"
        :class="{ 'is-active': projectFilter === project.id }"
        @click="pickProject(project.id)"
      >
        <span class="project-dot" :data-status="project.status" aria-hidden="true"></span>
        <span class="sidebar-item__label">{{ project.name }}</span>
        <span class="sidebar-item__count">{{ countForProject(project.id) }}</span>
      </button>
    </div>

    <div class="sidebar-section">
      <p class="sidebar-section__title">标签</p>
      <button
        v-for="tag in tags"
        :key="tag.id"
        type="button"
        class="sidebar-item"
        :class="{ 'is-active': tagFilter === tag.id }"
        @click="pickTag(tag.id)"
      >
        <span class="tag-dot" :data-color="tag.color" aria-hidden="true"></span>
        <span class="sidebar-item__label">{{ tag.name }}</span>
        <span class="sidebar-item__count">{{ countForTag(tag.id) }}</span>
      </button>
    </div>
  </div>
</template>

<style>
.tasks-sidebar__new {
  width: 100%;
  justify-content: flex-start;
}

.project-dot,
.tag-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: var(--radius-full);
  background: var(--color-border-strong);
}

.project-dot[data-status='active'] {
  background: var(--color-info);
}

.project-dot[data-status='planning'] {
  background: var(--color-text-tertiary);
}

.project-dot[data-status='paused'] {
  background: var(--color-warning);
}

.project-dot[data-status='done'] {
  background: var(--color-success);
}

.tag-dot[data-color='slate'] {
  background: var(--tag-slate-text);
}
.tag-dot[data-color='red'] {
  background: var(--tag-red-text);
}
.tag-dot[data-color='amber'] {
  background: var(--tag-amber-text);
}
.tag-dot[data-color='green'] {
  background: var(--tag-green-text);
}
.tag-dot[data-color='teal'] {
  background: var(--tag-teal-text);
}
.tag-dot[data-color='blue'] {
  background: var(--tag-blue-text);
}
.tag-dot[data-color='violet'] {
  background: var(--tag-violet-text);
}
</style>
