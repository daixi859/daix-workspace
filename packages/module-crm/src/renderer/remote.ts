/**
 * CRM 远端数据：请求序号、在途复用、缓存与写后失效都集中在这里。
 * 视图只读结果；写操作只声明失效范围，不自己拼刷新。
 */
import { ref, shallowRef, type ShallowRef } from 'vue'
import { service } from '@workbench/shell/data/service'
import type {
  CrmSessionInfo,
  CrmTask,
  HoursPeriod,
  IterationPeriod,
  OvertimeSummary,
  UnsubmittedInfo,
} from '@workbench/contracts/types'

interface ResourceOptions<A, T> {
  /** 还没取到数据时的占位值。 */
  empty: T
  /** 区分一次查询的参数键：换键就是换查询，旧请求的结果不能再写回。 */
  keyOf: (args: A) => string
  run: (args: A) => Promise<T>
}

/** 一次按参数加载的远端数据：同一键在途复用，旧请求后到不覆盖新结果。 */
function createResource<A, T>(options: ResourceOptions<A, T>) {
  const data = shallowRef(options.empty) as ShallowRef<T>
  const loading = ref(false)
  const error = ref('')
  let ticket = 0
  let inflight: { key: string; promise: Promise<void> } | null = null
  let last: { args: A } | null = null

  function start(key: string, args: A): Promise<void> {
    const current = ++ticket
    loading.value = true
    error.value = ''
    const entry: { key: string; promise: Promise<void> } = { key, promise: Promise.resolve() }
    entry.promise = (async () => {
      try {
        const next = await options.run(args)
        if (current === ticket) data.value = next
      } catch (cause) {
        if (current === ticket) error.value = cause instanceof Error ? cause.message : String(cause)
      } finally {
        if (current === ticket) loading.value = false
        // 只清理自己这一条：被失效顶掉的旧请求不能把新请求的登记也抹掉
        if (inflight === entry) inflight = null
      }
    })()
    inflight = entry
    return entry.promise
  }

  async function load(args: A): Promise<void> {
    const key = options.keyOf(args)
    last = { args }
    // 同一个键在途时复用：刷新按钮连点不会叠加请求
    if (inflight?.key === key) return inflight.promise
    return start(key, args)
  }

  /**
   * 失效：拿上次的参数重拉。写操作之后的刷新不能复用可能在写之前发出的在途请求，
   * 所以这里先摘掉登记再开新的一轮；从没拉过就跳过，交给首次进入时的加载。
   */
  function invalidate(): void {
    if (!last) return
    inflight = null
    void start(options.keyOf(last.args), last.args)
  }

  return { data, loading, error, load, invalidate }
}

interface DayRange {
  startDate: string
  endDate: string
}

/**
 * 查任意区间的未提交送审工时；未登录或接口失败返回 null（红点退回未知）。
 * 月账期红点与批量填工时弹窗都走这一个入口。
 */
export async function unsubmittedBetween(range: DayRange): Promise<UnsubmittedInfo | null> {
  try {
    const result = await service.crm.unsubmitted(range)
    return result.ok ? (result.data ?? null) : null
  } catch {
    return null
  }
}

const tasks = createResource<IterationPeriod, CrmTask[]>({
  empty: [],
  keyOf: (period) => period.startTime,
  run: async (period) => {
    const result = await service.crm.tasks(period)
    if (!result.ok) throw new Error(result.message ?? '任务加载失败')
    return result.data ?? []
  },
})

const overtime = createResource<HoursPeriod, OvertimeSummary | null>({
  empty: null,
  keyOf: (period) => period.startDate,
  run: async (period) => {
    const result = await service.crm.overtime(period)
    if (!result.ok) throw new Error(result.message ?? '加班统计失败')
    return result.data ?? null
  },
})

const unsubmitted = createResource<DayRange, number | null>({
  empty: null,
  keyOf: (range) => range.startDate + '~' + range.endDate,
  run: async (range) => {
    // 红点失败不值得打断页面：退回未知，下次刷新再试
    const info = await unsubmittedBetween(range)
    return info === null ? null : info.count
  },
})

const sessionInfo = shallowRef<CrmSessionInfo | null>(null)

async function loadSession(): Promise<void> {
  try {
    sessionInfo.value = await service.crm.session()
  } catch {
    sessionInfo.value = null
  }
}

/** CRM 的远端接口：数据、加载态与失效动作各一份，没有第二套规则。 */
export const crmRemote = {
  tasks: tasks.data,
  tasksLoading: tasks.loading,
  tasksError: tasks.error,
  overtime: overtime.data,
  overtimeLoading: overtime.loading,
  overtimeError: overtime.error,
  unsubmitted: unsubmitted.data,
  unsubmittedBetween,
  sessionInfo,
  loadSession,
  loadTasks: tasks.load,
  loadOvertime: overtime.load,
  loadUnsubmitted: unsubmitted.load,
  invalidateTasks: tasks.invalidate,
  invalidateUnsubmitted: unsubmitted.invalidate,
}
