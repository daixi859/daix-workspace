<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import UiCard from '@workbench/shell/ui/UiCard.vue'
import { initServices, runningCount, services, stats } from '../state'

// 概览页可能先于服务管理页挂载；initServices 幂等，事件与资源轮询只在首次接上
const ready = ref(false)
onMounted(async () => {
  await initServices()
  ready.value = true
})

// 资源占用条：与模块状态栏同一口径（本机系统占用，百分比 0~100）
const bars = computed(() => [
  { key: 'cpu', label: 'CPU', value: Math.round(stats.value.cpu) },
  { key: 'mem', label: '内存', value: Math.round(stats.value.mem) },
])

/** 占用 ≥90% 视为吃紧：条与数值转危险色。 */
function isHeavy(value: number): boolean {
  return value >= 90
}
</script>

<template>
  <UiCard title="服务管理" hint="运行数与本机资源占用" :loading="!ready">
    <div class="ov-svc">
      <p class="ov-svc__run">
        <span class="ov-svc__run-value">{{ runningCount }}</span>
        <span class="ov-svc__run-total">/ {{ services.length }} 运行中</span>
      </p>
      <ul class="ov-svc__bars">
        <li v-for="bar in bars" :key="bar.key" class="ov-svc__row">
          <span class="ov-svc__label">{{ bar.label }}</span>
          <span
            class="ov-svc__track"
            role="img"
            :aria-label="bar.label + '占用 ' + bar.value + '%'"
          >
            <span
              class="ov-svc__fill"
              :class="{ 'is-heavy': isHeavy(bar.value) }"
              :style="{ width: bar.value + '%' }"
            />
          </span>
          <span class="ov-svc__value" :class="{ 'is-heavy': isHeavy(bar.value) }">
            {{ bar.value }}%
          </span>
        </li>
      </ul>
    </div>
  </UiCard>
</template>

<style>
.ov-svc__run {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin: 0 0 var(--space-3);
}

.ov-svc__run-value {
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  font-variant-numeric: tabular-nums;
}

.ov-svc__run-total {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.ov-svc__bars {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ov-svc__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 24px;
}

.ov-svc__label {
  min-width: 4ch;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
}

/* 占用条：底槽与填充沿用 crm-progress 的做法，轮询 2s 一次，宽度加过渡防跳变 */
.ov-svc__track {
  flex: 1;
  height: 6px;
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  overflow: hidden;
}

.ov-svc__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--accent-solid);
  transition: width 600ms ease;
}

.ov-svc__fill.is-heavy {
  background: var(--color-danger);
}

.ov-svc__value {
  min-width: 4ch;
  text-align: end;
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.ov-svc__value.is-heavy {
  color: var(--color-danger);
}
</style>