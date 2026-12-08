<script setup lang="ts">
import type { TaskStatus } from '@shared/types'

const props = defineProps<{ status: TaskStatus }>()

const NAMES: Record<TaskStatus, string> = { todo: '待办', doing: '进行中', done: '已完成' }
</script>

<template>
  <span
    class="ui-task-status"
    :data-status="props.status"
    role="img"
    :aria-label="NAMES[props.status]"
    :title="NAMES[props.status]"
  >
    <svg viewBox="0 0 14 14" aria-hidden="true">
      <circle class="ui-task-status__ring" cx="7" cy="7" r="5.5" />
      <path
        v-if="props.status === 'doing'"
        class="ui-task-status__half"
        d="M7 1.5a5.5 5.5 0 0 1 0 11z"
      />
      <path
        v-if="props.status === 'done'"
        class="ui-task-status__check"
        d="M4.4 7.2l1.8 1.8 3.4-3.8"
      />
    </svg>
  </span>
</template>

<style>
.ui-task-status {
  display: inline-flex;
  flex: none;
  width: 14px;
  height: 14px;
}

.ui-task-status svg {
  width: 14px;
  height: 14px;
}

.ui-task-status__ring {
  fill: none;
  stroke: var(--color-text-tertiary);
  stroke-width: 1.4;
}

.ui-task-status__half {
  fill: var(--color-info);
}

.ui-task-status__check {
  fill: none;
  stroke: var(--accent-on-solid);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.ui-task-status[data-status='doing'] .ui-task-status__ring {
  stroke: var(--color-info);
}

.ui-task-status[data-status='done'] .ui-task-status__ring {
  fill: var(--color-success);
  stroke: var(--color-success);
}
</style>
