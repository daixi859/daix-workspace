<script setup lang="ts">
import { computed, ref } from 'vue'
import { Trash2 } from '@lucide/vue'
import { actions, entities } from '@renderer/data/entities'
import { toast } from '@renderer/shell/state'
import UiAvatar from '@renderer/ui/UiAvatar.vue'
import UiButton from '@renderer/ui/UiButton.vue'
import UiIconButton from '@renderer/ui/UiIconButton.vue'
import UiInput from '@renderer/ui/UiInput.vue'

const members = computed(() => entities.members.value)
const drafts = ref<Record<string, { name: string; role: string }>>({})
const newName = ref('')

function draftFor(id: string, name: string, role: string): { name: string; role: string } {
  return drafts.value[id] ?? { name, role }
}

function edit(
  id: string,
  name: string,
  role: string,
  patch: Partial<{ name: string; role: string }>,
): void {
  drafts.value = { ...drafts.value, [id]: { ...draftFor(id, name, role), ...patch } }
}

async function save(id: string, name: string, role: string): Promise<void> {
  const draft = drafts.value[id]
  if (!draft) return
  const nextName = draft.name.trim()
  const nextRole = draft.role.trim()
  delete drafts.value[id]
  if (!nextName || (nextName === name && nextRole === role)) return
  await actions.members.update(id, { name: nextName, role: nextRole })
  toast('成员已更新', 'success')
}

async function add(): Promise<void> {
  const name = newName.value.trim()
  if (!name) return
  await actions.members.create({ name })
  newName.value = ''
  toast('已添加成员', 'success')
}

async function remove(id: string, name: string): Promise<void> {
  await actions.members.remove(id)
  toast('已移除 ' + name)
}
</script>

<template>
  <section class="settings__group">
    <h2 class="settings__group-title">成员</h2>
    <p class="settings__group-hint">
      成员是本机维护的人员名单，没有账号。任务负责人、项目负责人、文档作者都指向这里。
    </p>

    <ul class="roster">
      <li v-for="member in members" :key="member.id" class="roster__row">
        <UiAvatar
          :name="draftFor(member.id, member.name, member.role).name"
          :color="member.color"
        />
        <UiInput
          class="roster__name"
          :model-value="draftFor(member.id, member.name, member.role).name"
          :label="'成员姓名 ' + member.name"
          @update:model-value="
            (value) => edit(member.id, member.name, member.role, { name: value })
          "
          @enter="save(member.id, member.name, member.role)"
          @blur="save(member.id, member.name, member.role)"
        />
        <UiInput
          class="roster__role"
          :model-value="draftFor(member.id, member.name, member.role).role"
          :label="'成员角色 ' + member.name"
          placeholder="角色"
          @update:model-value="
            (value) => edit(member.id, member.name, member.role, { role: value })
          "
          @enter="save(member.id, member.name, member.role)"
          @blur="save(member.id, member.name, member.role)"
        />
        <span v-if="member.isMe" class="roster__badge">本机用户</span>
        <UiIconButton
          v-else
          :icon="Trash2"
          :label="'移除成员 ' + member.name"
          size="sm"
          @click="remove(member.id, member.name)"
        />
      </li>
    </ul>

    <div class="roster__add">
      <UiInput v-model="newName" label="新成员姓名" placeholder="新成员姓名" @enter="add" />
      <UiButton variant="primary" :disabled="!newName.trim()" @click="add">添加成员</UiButton>
    </div>
  </section>
</template>

<style>
.roster {
  display: flex;
  flex-direction: column;
  max-width: 720px;
  border: var(--hairline) solid var(--color-border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.roster__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-raised);
}

.roster__row:last-child {
  border-block-end: 0;
}

.roster__name {
  flex: 0 0 160px;
}

.roster__role {
  flex: 1;
}

.roster__badge {
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--color-bg-selected);
  color: var(--accent-text);
  font-size: var(--text-xs);
}

.roster__add {
  display: flex;
  gap: var(--space-4);
  max-width: 420px;
}
</style>
