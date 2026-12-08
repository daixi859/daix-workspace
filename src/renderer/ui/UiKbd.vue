<script setup lang="ts">
defineProps<{ keys: string }>()
</script>

<template>
  <kbd class="ui-kbd">{{ keys }}</kbd>
</template>

<style>
.ui-kbd {
  display: inline-flex;
  align-items: center;
  min-width: 18px;
  height: 18px;
  padding-inline: 4px;
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-sm);
  background: var(--color-bg-raised);
  color: var(--color-text-tertiary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  line-height: 1;
  white-space: nowrap;
}
</style>
