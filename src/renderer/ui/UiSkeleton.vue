<script setup lang="ts">
// 基础骨架占位：内容没到之前用形状近似的色块占住版面，扫光提示等待中。
// 宽高由使用处给，贴近真实内容的形状；圆形头像用 round。
withDefaults(
  defineProps<{ width?: string; height?: string; round?: boolean }>(),
  { round: false },
)
</script>

<template>
  <span
    class="ui-skeleton"
    :class="{ 'is-round': round }"
    :style="{ width, height }"
    aria-hidden="true"
  ></span>
</template>

<style>
.ui-skeleton {
  display: block;
  flex: none;
  width: 100%;
  height: 0.9em;
  border-radius: var(--skeleton-radius);
  background:
    linear-gradient(100deg, transparent 32%, var(--skeleton-shimmer) 50%, transparent 68%)
      var(--color-skeleton);
  background-size: 220% 100%;
  animation: ui-skeleton-sweep var(--skeleton-sweep) var(--ease-out) infinite;
}

.ui-skeleton.is-round {
  border-radius: var(--radius-full);
}

@keyframes ui-skeleton-sweep {
  from {
    background-position: 110% 0;
  }
  to {
    background-position: -110% 0;
  }
}

/* 强制配色模式会去掉渐变，占位退成一整块系统灰 */
@media (forced-colors: active) {
  .ui-skeleton {
    background: GrayText;
    animation: none;
    forced-color-adjust: none;
  }
}
</style>