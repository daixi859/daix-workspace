<script setup lang="ts">
import { ref } from 'vue'
import { EyeOff, SlidersHorizontal } from '@lucide/vue'
import Content from '@workbench/shell/shell/components/Content.vue'
import { overviewCards } from '@workbench/shell/shell/overview'
import UiIconButton from '@workbench/shell/ui/UiIconButton.vue'
import UiEmpty from '@workbench/shell/ui/UiEmpty.vue'
import OverviewSettingsDialog from '../components/OverviewSettingsDialog.vue'

// 概览页不认识任何模块：卡片全部来自各模块清单里的 overviewCards，
// 显隐与顺序由 shell/overview.ts 按用户定制合并，这里只管栅格排版。
// 栅格声明顺序是主序；dense 允许 span 大的卡放不下当前行时，把后面
// span 小的卡回填到空洞，保证不留白——视觉排版优先于严格清单顺序。
const settingsOpen = ref(false)
</script>

<template>
  <Content class="overview" title="概览">
    <template #toolbar>
      <span class="content__toolbar-spacer" />
      <UiIconButton :icon="SlidersHorizontal" label="概览设置" @click="settingsOpen = true" />
    </template>

    <div class="module__body overview__body">
      <UiEmpty
        v-if="overviewCards.length === 0"
        :icon="EyeOff"
        title="没有显示中的卡片"
        description="在概览设置里把卡片重新打开；被禁用模块的卡片要先在设置 → 模块里启用。"
      />
      <div v-else class="overview__grid">
        <div
          v-for="card in overviewCards"
          :key="card.moduleId + ':' + card.id"
          class="overview__cell"
          :style="{ 'grid-column': 'span ' + (card.span ?? 1) }"
        >
          <component :is="card.component" />
        </div>
      </div>
    </div>

    <OverviewSettingsDialog v-model:open="settingsOpen" />
  </Content>
</template>

<style>
.overview__body {
  padding: var(--page-pad);
}

.overview__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  /* span 大的卡放不下当前行时，后面 span 小的卡回填空洞 */
  grid-auto-flow: dense;
  gap: var(--panel-gap);
}
</style>
