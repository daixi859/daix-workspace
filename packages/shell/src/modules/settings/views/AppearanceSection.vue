<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ACCENT_OPTIONS,
  DENSITY_OPTIONS,
  FONT_SCALE_OPTIONS,
  RADIUS_OPTIONS,
  THEME_OPTIONS,
  type AccentId,
  type ThemePreference,
} from '@workbench/contracts/appearance'
import UiInput from '@workbench/shell/ui/UiInput.vue'
import UiSegmented from '@workbench/shell/ui/UiSegmented.vue'
import { appearance, setAppearance } from '@workbench/shell/shell/state'
import SettingsSection from '@workbench/shell/shell/components/SettingsSection.vue'

const theme = computed<string>({
  get: () => appearance.value.theme,
  set: (value) => void setAppearance({ theme: value as ThemePreference }),
})

const density = computed<string>({
  get: () => appearance.value.density,
  set: (value) => void setAppearance({ density: value as typeof appearance.value.density }),
})

const radius = computed<string>({
  get: () => appearance.value.radius,
  set: (value) => void setAppearance({ radius: value as typeof appearance.value.radius }),
})

const fontScale = computed<string>({
  get: () => String(appearance.value.fontScale),
  set: (value) => void setAppearance({ fontScale: Number(value) as 90 | 100 | 110 | 125 }),
})

const themeOptions = THEME_OPTIONS.map((option) => ({ value: option.id, label: option.label }))
const densityOptions = DENSITY_OPTIONS.map((option) => ({ value: option.id, label: option.label }))
const radiusOptions = RADIUS_OPTIONS.map((option) => ({ value: option.id, label: option.label }))
const fontOptions = FONT_SCALE_OPTIONS.map((option) => ({
  value: String(option.id),
  label: option.label,
}))

const accentLabel = computed(
  () => ACCENT_OPTIONS.find((option) => option.id === appearance.value.accent)?.label ?? '',
)

function pickAccent(id: AccentId): void {
  void setAppearance({ accent: id })
}

/** 字体字段：输入只改草稿，失焦或回车才提交；外部变更只同步该字段，不打断另一格。 */
function useFontField(field: 'fontFamily' | 'fontMono') {
  const draft = ref(appearance.value[field])
  watch(
    () => appearance.value[field],
    (value) => {
      draft.value = value
    },
  )
  async function commit(): Promise<void> {
    if (draft.value.trim() === appearance.value[field]) return
    await setAppearance(
      field === 'fontFamily' ? { fontFamily: draft.value } : { fontMono: draft.value },
    )
  }
  return { draft, commit }
}

const { draft: fontDraft, commit: commitFont } = useFontField('fontFamily')
const { draft: monoDraft, commit: commitMono } = useFontField('fontMono')
</script>

<template>
  <SettingsSection title="外观">
    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">主题</span>
        <span class="settings__row-hint">跟随系统会读取操作系统的浅色 / 深色设置</span>
      </div>
      <div class="settings__row-control">
        <UiSegmented v-model="theme" :options="themeOptions" label="主题" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">强调色</span>
        <span class="settings__row-hint">当前：{{ accentLabel }}</span>
      </div>
      <div class="settings__row-control">
        <div class="swatches" role="radiogroup" aria-label="强调色">
          <button
            v-for="option in ACCENT_OPTIONS"
            :key="option.id"
            type="button"
            role="radio"
            class="swatch"
            :class="{ 'is-active': appearance.accent === option.id }"
            :data-accent="option.id"
            :aria-checked="appearance.accent === option.id"
            :aria-label="option.label"
            :title="option.label"
            @click="pickAccent(option.id)"
          >
            <span class="swatch__dot"></span>
          </button>
        </div>
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">密度</span>
        <span class="settings__row-hint">行高、控件高度与内边距</span>
      </div>
      <div class="settings__row-control">
        <UiSegmented v-model="density" :options="densityOptions" label="密度" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">圆角</span>
      </div>
      <div class="settings__row-control">
        <UiSegmented v-model="radius" :options="radiusOptions" label="圆角" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">字号</span>
        <span class="settings__row-hint">只缩放文字，不改变布局尺寸</span>
      </div>
      <div class="settings__row-control">
        <UiSegmented v-model="fontScale" :options="fontOptions" label="字号缩放" />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">界面字体</span>
        <span class="settings__row-hint">填字体名，逗号分隔多个；留空恢复默认</span>
      </div>
      <div class="settings__row-control">
        <UiInput
          v-model="fontDraft"
          class="font-input"
          label="界面字体"
          placeholder="默认字体"
          @enter="commitFont"
          @blur="commitFont"
        />
      </div>
    </div>

    <div class="settings__row">
      <div class="settings__row-label">
        <span class="settings__row-title">代码字体</span>
        <span class="settings__row-hint">日志、代码块等等宽文字使用；留空恢复默认</span>
      </div>
      <div class="settings__row-control">
        <UiInput
          v-model="monoDraft"
          class="font-input"
          label="代码字体"
          placeholder="默认字体"
          @enter="commitMono"
          @blur="commitMono"
        />
      </div>
    </div>
  </SettingsSection>

  <SettingsSection title="预览" hint="同一套组件，在亮色与暗色下同时成立。">
    <div class="previews">
      <figure class="preview" style="color-scheme: dark">
        <figcaption class="preview__caption">暗色</figcaption>
        <div class="preview__surface">
          <div class="preview__bar">
            <span class="preview__dot"></span>
            <span class="preview__bar-title">文档</span>
            <span class="preview__bar-meta">12</span>
          </div>
          <div class="preview__body">
            <p class="preview__eyebrow">本周到期</p>
            <p class="preview__row"><span class="preview__status"></span>官网首屏文案定稿</p>
            <p class="preview__row"><span class="preview__status is-doing"></span>门户登录联调</p>
            <div class="preview__tags">
              <span class="preview__tag">设计</span>
              <span class="preview__tag is-blue">前端</span>
            </div>
            <p class="preview__log">ready in 312 ms</p>
            <div class="preview__progress"><span></span></div>
            <div class="preview__actions">
              <span class="preview__button">新建文档</span>
              <span class="preview__input">搜索…</span>
            </div>
          </div>
        </div>
      </figure>

      <figure class="preview" style="color-scheme: light">
        <figcaption class="preview__caption">亮色</figcaption>
        <div class="preview__surface">
          <div class="preview__bar">
            <span class="preview__dot"></span>
            <span class="preview__bar-title">文档</span>
            <span class="preview__bar-meta">12</span>
          </div>
          <div class="preview__body">
            <p class="preview__eyebrow">本周到期</p>
            <p class="preview__row"><span class="preview__status"></span>官网首屏文案定稿</p>
            <p class="preview__row"><span class="preview__status is-doing"></span>门户登录联调</p>
            <div class="preview__tags">
              <span class="preview__tag">设计</span>
              <span class="preview__tag is-blue">前端</span>
            </div>
            <p class="preview__log">ready in 312 ms</p>
            <div class="preview__progress"><span></span></div>
            <div class="preview__actions">
              <span class="preview__button">新建文档</span>
              <span class="preview__input">搜索…</span>
            </div>
          </div>
        </div>
      </figure>
    </div>
  </SettingsSection>
</template>

<style>
.swatches {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.swatch {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-full);
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.swatch:hover {
  border-color: var(--color-border-strong);
}

.swatch.is-active {
  border-color: var(--color-text-secondary);
  box-shadow:
    0 0 0 2px var(--color-bg-canvas),
    0 0 0 3px var(--color-text-secondary);
}

.swatch__dot {
  width: 14px;
  height: 14px;
  border-radius: var(--radius-full);
  background: var(--accent-solid);
}

/* 色板预览各自的颜色，而不是当前强调色 */
.swatch[data-accent='celadon'] .swatch__dot {
  background: light-dark(var(--celadon-600), var(--celadon-300));
}

.swatch[data-accent='amber'] .swatch__dot {
  background: light-dark(var(--amber-600), var(--amber-300));
}

.swatch[data-accent='coral'] .swatch__dot {
  background: light-dark(var(--coral-600), var(--coral-300));
}

.swatch[data-accent='violet'] .swatch__dot {
  background: light-dark(var(--violet-600), var(--violet-300));
}

.swatch[data-accent='cobalt'] .swatch__dot {
  background: light-dark(var(--cobalt-600), var(--cobalt-300));
}

.previews {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
  max-width: 720px;
}

.preview {
  margin: 0;
  border: var(--hairline) solid var(--color-border-default);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.preview__caption {
  padding: var(--space-3) var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.preview__surface {
  background: var(--color-bg-canvas);
  color: var(--color-text-primary);
}

.preview__bar {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  height: 30px;
  padding-inline: var(--space-5);
  border-block-end: var(--hairline) solid var(--color-border-subtle);
  background: var(--color-bg-app);
  font-size: var(--text-sm);
}

.preview__dot {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-sm);
  background: var(--accent-solid);
}

.preview__bar-title {
  flex: 1;
  color: var(--color-text-secondary);
}

.preview__bar-meta {
  color: var(--color-text-tertiary);
  font-variant-numeric: tabular-nums;
}

.preview__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
}

.preview__eyebrow {
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}

.preview__row {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  height: 22px;
  padding-inline: var(--space-3);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  background: var(--color-bg-raised);
}

.preview__status {
  width: 10px;
  height: 10px;
  border: var(--hairline) solid var(--color-border-strong);
  border-radius: var(--radius-full);
}

.preview__status.is-doing {
  border-color: var(--color-info);
  background: linear-gradient(to right, var(--color-info) 50%, transparent 50%);
}

.preview__tags {
  display: flex;
  gap: var(--space-3);
  padding-block: var(--space-2);
}

.preview__tag {
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--tag-teal-soft);
  color: var(--tag-teal-text);
  font-size: var(--text-xs);
}

.preview__tag.is-blue {
  background: var(--tag-blue-soft);
  color: var(--tag-blue-text);
}

.preview__log {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
}

.preview__progress {
  height: 4px;
  border-radius: var(--radius-full);
  background: var(--color-border-default);
  overflow: hidden;
}

.preview__progress span {
  display: block;
  width: 62%;
  height: 100%;
  background: var(--accent-solid);
}

.preview__actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding-block-start: var(--space-2);
}

.preview__button {
  padding: 4px 10px;
  border-radius: var(--radius-md);
  background: var(--accent-solid);
  color: var(--accent-on-solid);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}

.preview__input {
  flex: 1;
  padding: 4px 8px;
  border: var(--hairline) solid var(--color-border-control);
  border-radius: var(--radius-md);
  background: var(--color-bg-sunken);
  color: var(--color-text-tertiary);
  font-size: var(--text-xs);
}
.font-input {
  width: 220px;
}
</style>
