#!/usr/bin/env node
// 某些环境（例如 DeepSeek Harness 的终端）会把 ELECTRON_RUN_AS_NODE 设为 1，
// 这会让 Electron 以纯 Node 运行、窗口起不来。这里在启动前把它清掉。
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

delete process.env.ELECTRON_RUN_AS_NODE

const require = createRequire(import.meta.url)
const pkgPath = require.resolve('electron-vite/package.json')
const bin = join(dirname(pkgPath), 'bin', 'electron-vite.js')

const child = spawn(process.execPath, [bin, 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: process.env,
})

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  else process.exit(code ?? 0)
})
