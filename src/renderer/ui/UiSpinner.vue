<script setup lang="ts">
// 基础加载指示：时长未知的等待用转圈表达，颜色跟随文字色。
// 旋转时长走 --loading-spin：减少动态时 token 自动放慢而不是停，
// 转着的圈才能说明程序没卡死。
withDefaults(defineProps<{ size?: 'xs' | 'sm' | 'md' }>(), { size: 'md' })
</script>

<template>
  <svg class="ui-spinner" :class="'is-' + size" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle class="ui-spinner__track" cx="12" cy="12" r="10" />
    <circle class="ui-spinner__arc" cx="12" cy="12" r="10" />
  </svg>
</template>

<style>
.ui-spinner {
  width: var(--spinner-h);
  height: var(--spinner-h);
  flex: none;
  animation: ui-spinner-rotate var(--loading-spin) linear infinite;
}

.ui-spinner.is-sm {
  width: var(--spinner-h-sm);
  height: var(--spinner-h-sm);
}

.ui-spinner.is-xs {
  width: var(--spinner-h-xs);
  height: var(--spinner-h-xs);
}

.ui-spinner circle {
  fill: none;
  stroke-width: 2.5;
  stroke-linecap: round;
}

/* 轨道整圈弱化，亮弧约四分之一（2π×10 ≈ 63） */
.ui-spinner__track {
  stroke: currentColor;
  opacity: 0.2;
}

.ui-spinner__arc {
  stroke: currentColor;
  stroke-dasharray: 16 47;
}

@keyframes ui-spinner-rotate {
  to {
    transform: rotate(1turn);
  }
}
</style>