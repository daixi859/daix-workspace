import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'electron-vite'

const root = import.meta.dirname
// @workbench/* 是工作区源码包，经 pnpm 软链解析，不配 alias（ADR 0012）。
// 它们写在 devDependencies 里，main/preload 的 externalizeDeps 因此不会把它们外部化。

export default defineConfig({
  main: {
    build: {
      rollupOptions: { input: { index: resolve(root, 'src/main/index.ts') } },
    },
  },
  preload: {
    build: {
      rollupOptions: { input: { index: resolve(root, 'src/preload/index.ts') } },
    },
  },
  renderer: {
    resolve: {
      alias: {
        '@renderer': resolve(root, 'src/renderer'),
        '@main': resolve(root, 'src/main'),
      },
    },
    plugins: [vue()],
  },
})
