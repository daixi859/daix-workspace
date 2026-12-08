<script setup lang="ts">
import { computed } from 'vue'
import { avatarText } from '@renderer/lib/text'

const props = withDefaults(defineProps<{ name: string; color?: number; size?: 'sm' | 'md' }>(), {
  color: 1,
  size: 'md',
})

const text = computed(() => avatarText(props.name))
</script>

<template>
  <span
    class="ui-avatar"
    :class="'is-' + size"
    :data-color="color"
    :title="name"
    aria-hidden="true"
  >
    {{ text }}
  </span>
</template>

<style>
.ui-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--avatar-size);
  height: var(--avatar-size);
  border-radius: var(--radius-full);
  background: var(--avatar-bg);
  color: var(--avatar-fg);
  font-size: 10px;
  font-weight: var(--weight-semibold);
  line-height: 1;
}

.ui-avatar.is-sm {
  width: 16px;
  height: 16px;
  font-size: 9px;
}

.ui-avatar[data-color='1'] {
  --avatar-bg: var(--avatar-1-bg);
  --avatar-fg: var(--avatar-1-fg);
}
.ui-avatar[data-color='2'] {
  --avatar-bg: var(--avatar-2-bg);
  --avatar-fg: var(--avatar-2-fg);
}
.ui-avatar[data-color='3'] {
  --avatar-bg: var(--avatar-3-bg);
  --avatar-fg: var(--avatar-3-fg);
}
.ui-avatar[data-color='4'] {
  --avatar-bg: var(--avatar-4-bg);
  --avatar-fg: var(--avatar-4-fg);
}
.ui-avatar[data-color='5'] {
  --avatar-bg: var(--avatar-5-bg);
  --avatar-fg: var(--avatar-5-fg);
}
.ui-avatar[data-color='6'] {
  --avatar-bg: var(--avatar-6-bg);
  --avatar-fg: var(--avatar-6-fg);
}
</style>
