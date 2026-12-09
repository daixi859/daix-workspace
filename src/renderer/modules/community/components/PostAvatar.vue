<script setup lang="ts">
import { ref, watch } from 'vue'

const props = withDefaults(defineProps<{ name: string; avatar: string; size?: 'md' | 'sm' }>(), {
  size: 'md',
})

/** 头像加载失败（地址失效或被策略拦下）时露出首字。 */
const failed = ref(false)
watch(
  () => props.avatar,
  () => {
    failed.value = false
  },
)
</script>

<template>
  <span class="post-avatar" :class="'is-' + size">
    <img v-if="avatar && !failed" :src="avatar" alt="" loading="lazy" @error="failed = true" />
    <span v-else class="post-avatar__letter">{{ name.slice(0, 1) || '友' }}</span>
  </span>
</template>

<style>
.post-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--post-avatar);
  height: var(--post-avatar);
  border-radius: var(--radius-full);
  overflow: hidden;
  background: var(--color-bg-sunken);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  user-select: none;
}

.post-avatar.is-sm {
  width: var(--post-avatar-sm);
  height: var(--post-avatar-sm);
  font-size: var(--text-xs);
}

.post-avatar img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
