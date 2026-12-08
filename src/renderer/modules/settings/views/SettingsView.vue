<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { SETTINGS_SECTIONS } from '../sections'
import AboutSection from './AboutSection.vue'
import AppearanceSection from './AppearanceSection.vue'
import MembersSection from './MembersSection.vue'
import ModulesSection from './ModulesSection.vue'
import ShortcutsSection from './ShortcutsSection.vue'
import TagsSection from './TagsSection.vue'

const route = useRoute()
const section = computed(() => (route.params.section as string) || 'appearance')
const meta = computed(
  () => SETTINGS_SECTIONS.find((item) => item.id === section.value) ?? SETTINGS_SECTIONS[0],
)
</script>

<template>
  <div class="module settings">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">{{ meta?.label }}</h1>
    </div>
    <div class="module__body settings__body">
      <AppearanceSection v-if="section === 'appearance'" />
      <ModulesSection v-else-if="section === 'modules'" />
      <MembersSection v-else-if="section === 'members'" />
      <TagsSection v-else-if="section === 'tags'" />
      <ShortcutsSection v-else-if="section === 'shortcuts'" />
      <AboutSection v-else />
    </div>
  </div>
</template>

<style>
.settings__body {
  padding: var(--page-pad);
}

.settings__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  max-width: 820px;
  padding-block: var(--space-6) var(--section-gap);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.settings__group:first-child {
  padding-block-start: 0;
}

.settings__group:last-child {
  border-block-end: 0;
}

.settings__group-title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.settings__group-hint {
  margin-block-start: calc(-1 * var(--space-4));
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.settings__row {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  align-items: center;
  gap: var(--space-7);
  min-height: var(--control-h);
}

.settings__row-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings__row-title {
  font-size: var(--text-md);
}

.settings__row-hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.settings__row-control {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-wrap: wrap;
}
</style>
