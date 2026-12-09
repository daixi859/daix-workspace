/** 服务扫描 — 规则逐条对齐 daix-gui 的 src-tauri/src/services.rs（源头是 daix-cli）。 */
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { PlmVersion, Service } from '@shared/types'
import { projectPaths } from './plm-config'

/** 提取 "--port=8081" 之类的旗标值。 */
function extractFlag(cmd: string, flag: string): string | null {
  const i = cmd.indexOf(flag)
  if (i < 0) return null
  const rest = cmd.slice(i + flag.length)
  const end = rest.indexOf(' ')
  return end < 0 ? rest : rest.slice(0, end)
}

function scanProject(dir: string, version: PlmVersion): Service[] {
  let pkg: unknown
  try {
    pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  } catch {
    return []
  }
  const scripts = (pkg as { scripts?: Record<string, unknown> } | null)?.scripts
  if (!scripts || typeof scripts !== 'object') return []

  const byName = new Map<string, Service>()
  for (const [key, value] of Object.entries(scripts)) {
    if (typeof value !== 'string') continue
    const isServeScript =
      key.startsWith('serve:') ||
      (key === 'serve' && value.includes('--name=')) ||
      key === 'serve-rpm'
    if (!isServeScript) continue

    const port = extractFlag(value, '--port=') ?? (key === 'serve-rpm' ? '8088' : '')
    const name = key.startsWith('serve:')
      ? key.slice('serve:'.length)
      : (extractFlag(value, '--name=') ?? key)
    const project = basename(dir)
    const projectPath = dir.replace(/\\/g, '/')
    const serviceKey = key.startsWith('serve:')
      ? projectPath + ':' + key
      : projectPath + ':' + key + ':' + name

    const svc: Service = {
      version,
      name,
      key,
      cmd: 'npm run ' + key,
      port,
      project,
      projectPath,
      serviceKey,
      selected: false,
      isDuplicate: false,
    }
    // 同项目内同名去重：保留 serve: 约定脚本（对齐 CLI）
    const kept = byName.get(name)
    if (kept && kept.key.startsWith('serve:')) continue
    byName.set(name, svc)
  }
  return [...byName.values()]
}

function markDuplicates(services: Service[]): void {
  const count = new Map<string, number>()
  for (const svc of services) count.set(svc.name, (count.get(svc.name) ?? 0) + 1)
  for (const svc of services) svc.isDuplicate = (count.get(svc.name) ?? 0) > 1
}

/** 按项目分组，组内按名称排序。 */
function sortServices(services: Service[]): void {
  services.sort((a, b) => {
    const pa = (a.project ?? '').toLowerCase()
    const pb = (b.project ?? '').toLowerCase()
    return pa.localeCompare(pb) || a.name.localeCompare(b.name)
  })
}

export function scanServices(version: PlmVersion): Service[] {
  const all: Service[] = []
  for (const dir of projectPaths(version)) {
    all.push(...scanProject(dir, version))
  }
  markDuplicates(all)
  sortServices(all)
  return all
}
