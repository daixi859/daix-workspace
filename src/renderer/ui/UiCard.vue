<script setup lang="ts">
import type { Component } from 'vue'
import { ArrowRight } from '@lucide/vue'
import UiSkeleton from './UiSkeleton.vue'

// 基础卡片外壳：统一的头（图标、标题、提示、跳转动作）与内容区。
// 各模块的概览卡用它自包内容，外壳的栅格布局不归卡片管。
// loading：异步数据没到时内容区换骨架条；kv：键值行列表的统一排印。
withDefaults(
  defineProps<{
    title?: string
    hint?: string
    icon?: Component
    actionLabel?: string
    loading?: boolean
  }>(),
  { loading: false },
)

defineEmits<{ action: [] }>()
</script>

<template>
  <section class="ui-card" :aria-busy="loading || undefined">
    <header v-if="title || hint || icon || actionLabel" class="ui-card__head">
      <component :is="icon" v-if="icon" class="ui-card__icon" aria-hidden="true" />
      <h2 v-if="title" class="ui-card__title">{{ title }}</h2>
      <span v-if="hint" class="ui-card__hint">{{ hint }}</span>
      <button
        v-if="actionLabel"
        type="button"
        class="ui-card__action"
        :aria-label="actionLabel"
        @click="$emit('action')"
      >
        <span>{{ actionLabel }}</span>
        <ArrowRight aria-hidden="true" />
      </button>
    </header>
    <!-- 加载中的骨架条：错宽几条占住版面，数据到了不跳动 -->
    <div v-if="loading" class="ui-card__skeleton" aria-hidden="true">
      <UiSkeleton v-for="i in 4" :key="i" :width="88 - (i % 3) * 18 + '%'" />
    </div>
    <div v-else class="ui-card__body"><slot /></div>
  </section>
</template>

<style>
.ui-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100%;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  background: var(--color-bg-surface);
  overflow: hidden;
}

.ui-card__head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 38px;
  padding-inline: var(--panel-pad);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.ui-card__icon {
  width: 14px;
  height: 14px;
  color: var(--color-text-tertiary);
}

.ui-card__title {
  font-size: var(--text-md);
  font-weight: var(--weight-semibold);
}

.ui-card__hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.ui-card__action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-inline-start: auto;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-text-tertiary);
  font: inherit;
  font-size: var(--text-sm);
  cursor: pointer;
}

.ui-card__action:hover {
  color: var(--color-text-primary);
}

.ui-card__action svg {
  width: 12px;
  height: 12px;
}

.ui-card__body {
  padding: var(--panel-pad);
}

.ui-card__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--panel-pad);
}

/* 键值行列表：概览卡里「标签 左、数值 右」的统一排印 */
.ui-card__kv {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ui-card__kv > li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 28px;
}

.ui-card__kv-label {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

.ui-card__kv-value {
  font-variant-numeric: tabular-nums;
}

.ui-card__kv-value.is-danger {
  color: var(--color-danger);
}
</style>