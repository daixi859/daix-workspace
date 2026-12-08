<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{ value: number; label: string; size?: 'sm' | 'md' }>(), {
  size: 'md',
})

const percent = computed(() => Math.round(Math.min(1, Math.max(0, props.value)) * 100))
</script>

<template>
  <div
    class="ui-progress"
    :class="'is-' + size"
    role="progressbar"
    :aria-label="label"
    :aria-valuenow="percent"
    aria-valuemin="0"
    aria-valuemax="100"
  >
    <span class="ui-progress__fill" :style="{ inlineSize: percent + '%' }"></span>
  </div>
</template>

<style>
.ui-progress {
  position: relative;
  width: 100%;
  height: var(--progress-h);
  border-radius: var(--progress-radius);
  background: var(--progress-bg);
  overflow: hidden;
}

.ui-progress.is-sm {
  height: 2px;
}

.ui-progress__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--progress-fill);
  transition: inline-size var(--duration-base) var(--ease-out);
}
</style>
