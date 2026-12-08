<script setup lang="ts">
import { computed, nextTick, ref, watch, type Component } from 'vue'
import { useRouter } from 'vue-router'
import { CheckSquare, Command, CornerDownLeft, FileText, Search, Table2 } from '@lucide/vue'
import { entities } from '@renderer/data/entities'
import UiKbd from '@renderer/ui/UiKbd.vue'
import { shellCommands } from '../commands'
import { manifestById } from '../registry'
import { enabledModules, paletteOpen } from '../state'

interface PaletteItem {
  id: string
  title: string
  hint?: string
  keywords?: string
  icon: Component
  shortcut?: string
  run: () => void
}

interface PaletteGroup {
  title: string
  items: PaletteItem[]
}

const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const input = ref<HTMLInputElement>()
const query = ref('')
const activeIndex = ref(0)

const groups = computed<PaletteGroup[]>(() => {
  const q = query.value.trim().toLowerCase()
  const match = (text: string, keywords = ''): boolean =>
    q.length === 0 || (text + ' ' + keywords).toLowerCase().includes(q)

  const result: PaletteGroup[] = []

  if (q.length > 0) {
    const tasks: PaletteItem[] = entities.tasks.value
      .filter((task) => match(task.title, task.key))
      .slice(0, 6)
      .map((task) => ({
        id: 'task:' + task.id,
        title: task.title,
        hint: task.key,
        icon: CheckSquare,
        run: () => {
          void router.push('/tasks')
          manifestById.get('tasks')?.reveal?.('task', task.id)
        },
      }))
    if (tasks.length) result.push({ title: '任务', items: tasks })

    const docs: PaletteItem[] = entities.documents.value
      .filter((doc) => doc.kind === 'doc' && match(doc.title))
      .slice(0, 6)
      .map((doc) => ({
        id: 'doc:' + doc.id,
        title: doc.title,
        hint: '文档',
        icon: FileText,
        run: () => {
          void router.push('/docs')
          manifestById.get('docs')?.reveal?.('doc', doc.id)
        },
      }))
    if (docs.length) result.push({ title: '文档', items: docs })

    const projects: PaletteItem[] = entities.projects.value
      .filter((project) => match(project.name, project.key))
      .slice(0, 6)
      .map((project) => ({
        id: 'project:' + project.id,
        title: project.name,
        hint: project.key,
        icon: Table2,
        run: () => {
          void router.push('/projects')
          manifestById.get('projects')?.reveal?.('project', project.id)
        },
      }))
    if (projects.length) result.push({ title: '项目', items: projects })
  }

  const modules = enabledModules.value
    .map((id, index) => ({ manifest: manifestById.get(id), index }))
    .filter((entry) => entry.manifest && match(entry.manifest.title, '模块 前往 module'))
    .map((entry) => ({
      id: 'module:' + entry.manifest!.id,
      title: '前往 ' + entry.manifest!.title,
      hint: '/' + entry.manifest!.id,
      icon: entry.manifest!.icon,
      shortcut: 'Mod+' + (entry.index + 1),
      run: () => void router.push('/' + entry.manifest!.id),
    }))
  if (modules.length) result.push({ title: '模块', items: modules })

  const commands: PaletteItem[] = []
  for (const id of enabledModules.value) {
    const manifest = manifestById.get(id)
    if (!manifest) continue
    for (const command of manifest.commands()) {
      if (!match(command.title, command.keywords)) continue
      commands.push({
        id: command.id,
        title: command.title,
        keywords: command.keywords,
        icon: manifest.icon,
        shortcut: command.shortcut,
        run: command.run,
      })
    }
  }
  for (const command of shellCommands()) {
    if (!match(command.title, command.keywords)) continue
    commands.push({
      id: command.id,
      title: command.title,
      keywords: command.keywords,
      icon: Command,
      shortcut: command.shortcut,
      run: command.run,
    })
  }
  if (commands.length) result.push({ title: '命令', items: commands })

  return result
})

const flat = computed<PaletteItem[]>(() => groups.value.flatMap((group) => group.items))

watch(query, () => {
  activeIndex.value = 0
})

watch(activeIndex, (index) => {
  const id = 'palette-item-' + index
  document.getElementById(id)?.scrollIntoView({ block: 'nearest' })
})

watch(paletteOpen, (open) => {
  const el = dialog.value
  if (!el) return
  if (open) {
    query.value = ''
    activeIndex.value = 0
    if (!el.open) el.showModal()
    void nextTick(() => input.value?.focus())
  } else if (el.open) {
    el.close()
  }
})

function close(): void {
  paletteOpen.value = false
}

function run(item: PaletteItem | undefined): void {
  if (!item) return
  close()
  item.run()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    if (flat.value.length) activeIndex.value = (activeIndex.value + 1) % flat.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    if (flat.value.length) {
      activeIndex.value = (activeIndex.value - 1 + flat.value.length) % flat.value.length
    }
  } else if (event.key === 'Enter') {
    event.preventDefault()
    run(flat.value[activeIndex.value])
  }
}
</script>

<template>
  <dialog ref="dialog" class="palette" closedby="any" @close="close">
    <div class="palette__field">
      <Search class="palette__icon" aria-hidden="true" />
      <input
        ref="input"
        v-model="query"
        class="palette__input"
        type="text"
        role="combobox"
        aria-label="搜索任务、文档、项目，或运行命令"
        aria-expanded="true"
        aria-controls="palette-results"
        :aria-activedescendant="flat.length ? 'palette-item-' + activeIndex : undefined"
        placeholder="搜索任务、文档、项目，或运行命令"
        autocomplete="off"
        spellcheck="false"
        @keydown="onKeydown"
      />
      <UiKbd keys="Esc" />
    </div>
    <div id="palette-results" class="palette__results" role="listbox" aria-label="结果">
      <template v-for="group in groups" :key="group.title">
        <p class="palette__group">{{ group.title }}</p>
        <button
          v-for="item in group.items"
          :id="'palette-item-' + flat.indexOf(item)"
          :key="item.id"
          type="button"
          role="option"
          class="palette__item"
          :class="{ 'is-active': flat.indexOf(item) === activeIndex }"
          :aria-selected="flat.indexOf(item) === activeIndex"
          @mouseenter="activeIndex = flat.indexOf(item)"
          @click="run(item)"
        >
          <component :is="item.icon" class="palette__item-icon" aria-hidden="true" />
          <span class="palette__item-title">{{ item.title }}</span>
          <span v-if="item.hint" class="palette__item-hint">{{ item.hint }}</span>
          <UiKbd v-if="item.shortcut" :keys="item.shortcut" />
        </button>
      </template>
      <p v-if="groups.length === 0" class="palette__empty">没有匹配的结果</p>
    </div>
    <footer class="palette__foot">
      <span><UiKbd keys="↑" /><UiKbd keys="↓" />选择</span>
      <span><CornerDownLeft aria-hidden="true" />执行</span>
      <span><UiKbd keys="Esc" />关闭</span>
    </footer>
  </dialog>
</template>

<style>
.palette {
  width: min(var(--palette-w), calc(100vw - 48px));
  max-height: min(60vh, 520px);
  margin: 12vh auto auto;
  padding: 0;
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-lg);
  background: var(--color-bg-overlay);
  box-shadow: var(--menu-shadow);
  color: var(--color-text-primary);
  overflow: hidden;
  opacity: 0;
  translate: 0 -8px;
  transition:
    opacity var(--duration-base) var(--ease-out),
    translate var(--duration-base) var(--ease-out),
    overlay var(--duration-base) allow-discrete,
    display var(--duration-base) allow-discrete;
}

.palette[open] {
  opacity: 1;
  translate: 0 0;
}

@starting-style {
  .palette[open] {
    opacity: 0;
    translate: 0 -8px;
  }
}

.palette::backdrop {
  background: var(--color-bg-backdrop);
}

.palette__field {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  height: 44px;
  padding-inline: var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
}

.palette__icon {
  width: 15px;
  height: 15px;
  color: var(--color-text-tertiary);
}

.palette__input {
  flex: 1;
  height: 100%;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--color-text-primary);
  font-size: var(--text-md);
}

.palette__input::placeholder {
  color: var(--color-text-tertiary);
}

.palette__results {
  max-height: calc(min(60vh, 520px) - 44px - 34px);
  overflow: auto;
  padding: var(--space-3) var(--space-3) var(--space-4);
}

.palette__group {
  padding: var(--space-3) var(--space-3) var(--space-2);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}

.palette__item {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  width: 100%;
  height: var(--palette-item-h);
  padding-inline: var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  text-align: start;
}

.palette__item.is-active {
  background: var(--palette-bg-active);
}

.palette__item-icon {
  width: 15px;
  height: 15px;
  color: var(--color-text-tertiary);
}

.palette__item-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette__item-hint {
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  font-variant-numeric: tabular-nums;
}

.palette__empty {
  padding: var(--space-9) 0;
  color: var(--color-text-tertiary);
  font-size: var(--text-sm);
  text-align: center;
}

.palette__foot {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  height: 34px;
  padding-inline: var(--space-5);
  border-block-start: var(--hairline) solid var(--color-border-subtle);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.palette__foot span {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
}

.palette__foot svg {
  width: 12px;
  height: 12px;
}
</style>
