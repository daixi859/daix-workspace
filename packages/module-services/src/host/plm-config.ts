/** PLM 项目路径与模块界面状态的持久化：存 workbench.db 的 app_kv（ADR 0007）。 */
import { parsePathList } from '@workbench/contracts/plm-paths'
import { PLM_VERSIONS, SERVICES_TABS } from '@workbench/contracts/types'
import type { PlmPaths, PlmVersion, PlmVersionState, ServicesState } from '@workbench/contracts/types'
import type { WorkbenchDb } from '@workbench/host/db'

const PATHS_KEY = 'services.paths'
const STATE_KEY = 'services.state'

function emptyVersionState(): PlmVersionState {
  return { currentServiceKey: '', selectedServiceKeys: [] }
}

function defaultPaths(): PlmPaths {
  return parsePaths({})
}

function parsePaths(raw: unknown): PlmPaths {
  const input = (raw ?? {}) as Partial<Record<PlmVersion, unknown>>
  const paths = {} as PlmPaths
  for (const version of PLM_VERSIONS) paths[version] = parsePathList(input[version])
  return paths
}

export function loadPaths(db: WorkbenchDb): PlmPaths {
  const raw = db.kvGet(PATHS_KEY)
  if (raw === null) return defaultPaths()
  try {
    return parsePaths(JSON.parse(raw))
  } catch {
    return defaultPaths()
  }
}

export function savePaths(db: WorkbenchDb, input: unknown): PlmPaths {
  const paths = parsePaths(input)
  db.kvSet(PATHS_KEY, JSON.stringify(paths))
  return paths
}

/** 扫描与代理同步用的项目目录列表。 */
export function projectPaths(db: WorkbenchDb, version: PlmVersion): string[] {
  return loadPaths(db)[version]
}

export function loadServicesState(db: WorkbenchDb): ServicesState {
  let saved: Partial<ServicesState> = {}
  const raw = db.kvGet(STATE_KEY)
  if (raw !== null) {
    try {
      saved = JSON.parse(raw) as Partial<ServicesState>
    } catch {
      saved = {}
    }
  }
  const version: PlmVersion = PLM_VERSIONS.find((v) => v === saved.version) ?? 'v20'
  const tab = SERVICES_TABS.find((candidate) => candidate === saved.tab) ?? 'logs'
  const versions = {} as Record<PlmVersion, PlmVersionState>
  for (const v of PLM_VERSIONS) {
    versions[v] = emptyVersionState()
    const slot = saved.versions?.[v]
    if (!slot) continue
    versions[v] = {
      currentServiceKey: typeof slot.currentServiceKey === 'string' ? slot.currentServiceKey : '',
      selectedServiceKeys: Array.isArray(slot.selectedServiceKeys)
        ? slot.selectedServiceKeys.filter((key): key is string => typeof key === 'string')
        : [],
    }
  }
  return { version, tab, versions }
}

export function saveServicesState(db: WorkbenchDb, state: ServicesState): void {
  db.kvSet(STATE_KEY, JSON.stringify(state))
}
