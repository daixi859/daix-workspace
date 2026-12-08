<script setup lang="ts">
import type { ProjectStatus } from '@shared/types'

const props = defineProps<{ status: ProjectStatus }>()

const NAMES: Record<ProjectStatus, string> = {
  planning: '规划中',
  active: '进行中',
  paused: '已暂停',
  done: '已完成',
}
</script>

<template>
  <span
    class="ui-project-status"
    :data-status="props.status"
    role="img"
    :aria-label="NAMES[props.status]"
    :title="NAMES[props.status]"
  >
    <svg viewBox="0 0 14 14" aria-hidden="true">
      <circle class="ui-project-status__ring" cx="7" cy="7" r="5.5" />
      <circle
        v-if="props.status === 'active'"
        class="ui-project-status__dot"
        cx="7"
        cy="7"
        r="2.4"
      />
      <path
        v-if="props.status === 'paused'"
        class="ui-project-status__pause"
        d="M5.4 4.6v4.8M8.6 4.6v4.8"
      />
      <path
        v-if="props.status === 'done'"
        class="ui-project-status__check"
        d="M4.4 7.2l1.8 1.8 3.4-3.8"
      />
    </svg>
  </span>
</template>

<style>
.ui-project-status {
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
}

.ui-project-status svg {
  width: 14px;
  height: 14px;
}

.ui-project-status__ring {
  fill: none;
  stroke: var(--color-text-tertiary);
  stroke-width: 1.4;
}

.ui-project-status__dot {
  fill: var(--color-info);
}

.ui-project-status__pause {
  fill: none;
  stroke: var(--color-warning);
  stroke-width: 1.6;
  stroke-linecap: round;
}

.ui-project-status__check {
  fill: none;
  stroke: var(--accent-on-solid);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ui-project-status[data-status='active'] .ui-project-status__ring {
  stroke: var(--color-info);
}

.ui-project-status[data-status='paused'] .ui-project-status__ring {
  stroke: var(--color-warning);
}

.ui-project-status[data-status='done'] .ui-project-status__ring {
  fill: var(--color-success);
  stroke: var(--color-success);
}
</style>
