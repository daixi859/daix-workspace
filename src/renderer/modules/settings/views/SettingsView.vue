<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Content from '@renderer/shell/components/Content.vue'
import SettingsSidebar from '../components/SettingsSidebar.vue'
import { settingsSections } from '../sections'
import AboutSection from './AboutSection.vue'
import AppearanceSection from './AppearanceSection.vue'
import ModulesSection from './ModulesSection.vue'
import ShortcutsSection from './ShortcutsSection.vue'
import TagsSection from './TagsSection.vue'

const route = useRoute()
const router = useRouter()
const section = computed(() => (route.params.section as string) || 'appearance')
const meta = computed(
  () =>
    settingsSections.value.find((item) => item.id === section.value) ?? settingsSections.value[0],
)
const moduleSection = computed(() => meta.value?.component)

// 模块被禁用后它注册的分区会消失，停在上面时退回第一个可用分区
watch(
  settingsSections,
  (list) => {
    if (list.length > 0 && !list.some((item) => item.id === section.value)) {
      void router.replace('/settings/' + list[0].id)
    }
  },
  { immediate: true },
)
</script>

<template>
  <Content class="settings" :title="meta?.label">
    <template #sidebar><SettingsSidebar /></template>
    <div class="module__body settings__body">
      <AppearanceSection v-if="section === 'appearance'" />
      <ModulesSection v-else-if="section === 'modules'" />
      <TagsSection v-else-if="section === 'tags'" />
      <ShortcutsSection v-else-if="section === 'shortcuts'" />
      <AboutSection v-else-if="section === 'about'" />
      <component :is="moduleSection" v-else-if="moduleSection" />
      <AppearanceSection v-else />
    </div>
  </Content>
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
