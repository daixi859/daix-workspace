<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import UiButton from '@renderer/ui/UiButton.vue'
import {
  activeViewId,
  countForTag,
  countForView,
  createOpen,
  selectedId,
  tagFilter,
} from '../state'

const views = computed(() => [...entities.projectViews.value].sort((a, b) => a.order - b.order))
const tags = computed(() => entities.tags.value)

function pickView(id: string): void {
  activeViewId.value = id
  tagFilter.value = null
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
        新建项目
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
