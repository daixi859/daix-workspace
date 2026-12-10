<script setup lang="ts">
import { computed } from 'vue'
import { enabledModules } from '@renderer/shell/state'
import { moduleOverviewCards } from '@renderer/shell/registry'

// 概览页不认识任何模块：卡片全部来自各模块清单里的 overviewCards，
// 只按当前启用模块过滤。栅格声明顺序是主序；dense 允许 span 大的卡
// 放不下当前行时，把后面 span 小的卡回填到空洞，保证不留白——
// 视觉排版优先于严格清单顺序。
const cards = computed(() => {
  const enabled = new Set(enabledModules.value)
  return moduleOverviewCards.filter((card) => enabled.has(card.moduleId))
})
</script>

<template>
  <div class="module overview">
    <div class="module__toolbar">
      <h1 class="module__toolbar-title">概览</h1>
    </div>

    <div class="module__body overview__body">
      <div class="overview__grid">
        <div
          v-for="card in cards"
          :key="card.moduleId + ':' + card.id"
          class="overview__cell"
          :style="{ 'grid-column': 'span ' + (card.span ?? 1) }"
        >
          <component :is="card.component" />
        </div>
      </div>
    </div>
  </div>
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