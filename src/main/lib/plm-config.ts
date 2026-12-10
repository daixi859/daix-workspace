/** PLM 项目路径与模块界面状态的持久化：存 workbench.db 的 app_kv（ADR 0007）。 */
import { parsePathList } from '@shared/plm-paths'
import type { PlmPaths, PlmVersion, PlmVersionState, ServicesState } from '@shared/types'
import type { WorkbenchDb } from '../db'

const PATHS_KEY = 'services.paths'
const STATE_KEY = 'services.state'

const VERSIONS: readonly PlmVersion[] = ['v20', 'v11']

function emptyVersionState(): PlmVersionState {
  return { currentServiceKey: '', selectedServiceKeys: [] }
}

function defaultPaths(): PlmPaths {
  return { v20: [], v11: [] }
}

export function loadPaths(db: WorkbenchDb): PlmPaths {
  const raw = db.kvGet(PATHS_KEY)
  if (raw === null) return defaultPaths()
  try {
    const parsed = JSON.parse(raw) as Partial<PlmPaths>
    return { v20: parsePathList(parsed.v20), v11: parsePathList(parsed.v11) }
  } catch {
    return defaultPaths()
  }
}

export function savePaths(db: WorkbenchDb, input: unknown): PlmPaths {
  const raw = (input ?? {}) as Partial<PlmPaths>
  const paths: PlmPaths = { v20: parsePathList(raw.v20), v11: parsePathList(raw.v11) }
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
  const version: PlmVersion = saved.version === 'v11' ? 'v11' : 'v20'
  const tab: ServicesState['tab'] = saved.tab === 'proxy' ? 'proxy' : 'logs'
  const versions: Record<PlmVersion, PlmVersionState> = {
    v20: emptyVersionState(),
    v11: emptyVersionState(),
  }
  for (const v of VERSIONS) {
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
