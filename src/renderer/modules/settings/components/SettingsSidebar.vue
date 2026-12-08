<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { SETTINGS_SECTIONS } from '../sections'

const route = useRoute()
const current = computed(() => (route.params.section as string) || 'appearance')
</script>

<template>
  <nav class="settings-nav" aria-label="设置分组">
    <RouterLink
      v-for="section in SETTINGS_SECTIONS"
      :key="section.id"
      :to="'/settings/' + section.id"
      class="settings-nav__item"
      :class="{ 'is-active': current === section.id }"
      :aria-current="current === section.id ? 'page' : undefined"
    >
      <component :is="section.icon" aria-hidden="true" />
      <span>{{ section.label }}</span>
    </RouterLink>
  </nav>
</template>

<style>
.settings-nav {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: var(--space-4) var(--space-4) 0;
}

.settings-nav__item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  height: var(--sidebar-item-h);
  padding-inline: var(--space-4);
  border-radius: var(--sidebar-item-radius);
  color: var(--color-text-secondary);
  font-size: var(--text-md);
}

.settings-nav__item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
  text-decoration: none;
}

.settings-nav__item.is-active {
  background: var(--color-bg-selected);
  color: var(--color-text-primary);
  text-decoration: none;
}

.settings-nav__item svg {
  width: 15px;
  height: 15px;
  color: currentColor;
  opacity: 0.8;
}
</style>
