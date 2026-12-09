<script setup lang="ts">
defineProps<{ title: string; hint?: string }>()
</script>

<template>
  <section class="settings__group">
    <h2 class="settings__group-title">{{ title }}</h2>
    <p v-if="hint" class="settings__group-hint">{{ hint }}</p>
    <slot />
  </section>
</template>
