<script setup lang="ts">
/**
 * React 实验的 Vue 宿主：把 2dgd-study 的 React 章节挂进影子 DOM。
 * 影子根隔离 study 的整页样式（纸面、控件、代码块），不污染工作台的设计变量。
 * 父组件用 :key="slug" 重挂，所以这里不处理 chapter 变化。
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import studyCss from '../demos/study.css?inline'
import { DemoPage } from './DemoPage.tsx'
import type { Chapter } from '../demos/chapters/types.ts'

const props = defineProps<{ chapter: Chapter; bookSlug?: string }>()
const host = ref<HTMLElement | null>(null)
let root: Root | null = null

onMounted(() => {
  const element = host.value
  if (!element) return
  // core/input.ts 的键盘守卫认这个标记：焦点在本实验外时不抢键。
  element.setAttribute('data-demo', '')
  const shadow = element.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = studyCss
  shadow.append(style)
  const sheet = document.createElement('div')
  sheet.className = 'demo-root'
  shadow.append(sheet)
  root = createRoot(sheet)
  root.render(createElement(DemoPage, { chapter: props.chapter, bookSlug: props.bookSlug ?? null }))
})

onBeforeUnmount(() => {
  root?.unmount()
  root = null
})
</script>

<template>
  <div ref="host" class="demo-host"></div>
</template>

<style>
.demo-host {
  display: block;
  width: 100%;
}
</style>
