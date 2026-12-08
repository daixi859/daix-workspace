<script setup lang="ts">
import { computed } from 'vue'
import { me } from '@renderer/data/entities'
import { dueThisWeek } from '@renderer/data/selectors'
import { OVERVIEW_VIEWS, overviewView } from '../state'

const mineDue = computed(
  () => dueThisWeek.value.filter((task) => task.assigneeId === me.value?.id).length,
)
</script>

<template>
  <div class="sidebar-section">
    <p class="sidebar-section__title">视图</p>
    <button
      v-for="view in OVERVIEW_VIEWS"
      :key="view.id"
      type="button"
      class="sidebar-item"
      :class="{ 'is-active': overviewView === view.id }"
      :aria-current="overviewView === view.id ? 'page' : undefined"
      @click="overviewView = view.id"
    >
      <span class="sidebar-item__label">{{ view.label }}</span>
      <span v-if="view.id === 'mine' && mineDue > 0" class="sidebar-item__count">{{
        mineDue
      }}</span>
    </button>
  </div>
</template>
