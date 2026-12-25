<script setup lang="ts">
import { X } from '@lucide/vue'
import type { TagColor } from '@workbench/contracts/types'

withDefaults(defineProps<{ color?: TagColor; removable?: boolean; label?: string }>(), {
  color: 'slate',
  removable: false,
})

defineEmits<{ remove: [] }>()
</script>

<template>
  <span class="ui-tag" :data-color="color">
    <span class="ui-tag__dot" aria-hidden="true"></span>
    <span class="ui-tag__text"><slot /></span>
    <button
      v-if="removable"
      type="button"
      class="ui-tag__remove"
      :aria-label="'移除标签 ' + label"
      @click.stop="$emit('remove')"
    >
      <X aria-hidden="true" />
    </button>
  </span>
</template>

<style>
.ui-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  height: var(--tag-h);
  padding-inline: var(--tag-px);
  border-radius: var(--tag-radius);
  background: var(--tag-soft);
  color: var(--tag-text);
  font-size: var(--tag-font);
  font-weight: var(--weight-medium);
  line-height: 1;
  white-space: nowrap;
}

.ui-tag__dot {
  width: 5px;
  height: 5px;
  border-radius: var(--radius-full);
  background: currentColor;
}

.ui-tag__text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ui-tag__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  margin-inline-end: -2px;
  border-radius: var(--radius-sm);
  color: inherit;
  opacity: 0.7;
}

.ui-tag__remove:hover {
  opacity: 1;
}

.ui-tag__remove svg {
  width: 10px;
  height: 10px;
}

.ui-tag[data-color='slate'] {
  --tag-soft: var(--tag-slate-soft);
  --tag-text: var(--tag-slate-text);
}
.ui-tag[data-color='red'] {
  --tag-soft: var(--tag-red-soft);
  --tag-text: var(--tag-red-text);
}
.ui-tag[data-color='amber'] {
  --tag-soft: var(--tag-amber-soft);
  --tag-text: var(--tag-amber-text);
}
.ui-tag[data-color='green'] {
  --tag-soft: var(--tag-green-soft);
  --tag-text: var(--tag-green-text);
}
.ui-tag[data-color='teal'] {
  --tag-soft: var(--tag-teal-soft);
  --tag-text: var(--tag-teal-text);
}
.ui-tag[data-color='blue'] {
  --tag-soft: var(--tag-blue-soft);
  --tag-text: var(--tag-blue-text);
}
.ui-tag[data-color='violet'] {
  --tag-soft: var(--tag-violet-soft);
  --tag-text: var(--tag-violet-text);
}
</style>
