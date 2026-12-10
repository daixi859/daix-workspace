/** CRM 模块状态：远端只读数据放模块内，不进实体缓存；改数一律走数据服务。 */
import { computed, ref, shallowRef } from 'vue'
import { service } from '@renderer/data/service'
import { endOfWeek, toIsoDay } from '@renderer/lib/date'
import type {
  CrmResult,
  CrmSessionInfo,
  CrmTask,
  FillHoursInput,
  FillHoursResult,
  HoursPeriod,
  IterationPeriod,
  OvertimeSummary,
  UnsubmittedInfo,
  WeekHoursInfo,
} from '@shared/types'
import { hoursMonthOptions, hoursPeriod, iterationOptions, iterationPeriod } from './period'

export const ITERATION_OPTIONS = iterationOptions()
export const HOURS_OPTIONS = hoursMonthOptions()

export const iterationAnchor = ref(ITERATION_OPTIONS[0]?.value ?? toIsoDay(new Date()))
export const hoursAnchor = ref(HOURS_OPTIONS[0]?.value ?? toIsoDay(new Date()))

const tasks = shallowRef<CrmTask[]>([])
const tasksLoading = ref(false)
const tasksError = ref('')
const overtime = shallowRef<OvertimeSummary | null>(null)
const overtimeLoading = ref(false)
const overtimeError = ref('')
const unsubmitted = ref<number | null>(null)
const sessionInfo = ref<CrmSessionInfo | null>(null)

export {
  tasks,
  tasksLoading,
  tasksError,
  overtime,
  overtimeLoading,
  overtimeError,
  unsubmitted,
  sessionInfo,
}

export const iteration = computed<IterationPeriod>(() => iterationPeriod(iterationAnchor.value))
export const hours = computed<HoursPeriod>(() => hoursPeriod(hoursAnchor.value))
export const overtimeTotalHour = computed<string | null>(() => {
  const summary = overtime.value
  return summary ? String(Math.round((summary.totalMinutes / 60) * 10) / 10) : null
})
export const unfinishedTaskCount = computed(() => tasks.value.filter((task) => !task.done).length)
export const needsSetup = computed(
  () => sessionInfo.value !== null && !sessionInfo.value.hasCredentials,
)

export async function loadSessionInfo(): Promise<void> {
  try {
    sessionInfo.value = await service.crm.session()
  } catch {
    sessionInfo.value = null
  }
}

// 请求序号：切换迭代周期时新请求不能因为「上一次还在跑」被丢掉，旧结果也不能覆盖新周期
let tasksRequestId = 0

export async function loadTasks(): Promise<void> {
  const requestId = ++tasksRequestId
  tasksLoading.value = true
  tasksError.value = ''
  try {
    const result = await service.crm.tasks(iteration.value)
    if (requestId !== tasksRequestId) return
    if (result.ok) {
      tasks.value = result.data ?? []
    } else {
      tasksError.value = result.message ?? '任务加载失败'
    }
  } catch (error) {
    if (requestId !== tasksRequestId) return
    tasksError.value = error instanceof Error ? error.message : String(error)
  } finally {
    if (requestId === tasksRequestId) tasksLoading.value = false
  }
}

// 同一工时月账期的查询在途时复用，刷新按钮不会叠加请求；换了账期必须重新查
let overtimeInFlight: { key: string; run: Promise<void> } | null = null

export async function loadOvertime(): Promise<void> {
  const key = hours.value.startDate
  if (overtimeInFlight && overtimeInFlight.key === key) return overtimeInFlight.run
  overtimeLoading.value = true
  overtimeError.value = ''
  const run = (async () => {
    try {
      const result = await service.crm.overtime(hours.value)
      if (result.ok) {
        overtime.value = result.data ?? null
      } else {
        overtimeError.value = result.message ?? '加班统计失败'
      }
    } catch (error) {
      overtimeError.value = error instanceof Error ? error.message : String(error)
    } finally {
      overtimeLoading.value = false
      if (overtimeInFlight && overtimeInFlight.key === key) overtimeInFlight = null
    }
  })()
  overtimeInFlight = { key, run }
  return run
}

export async function loadUnsubmitted(): Promise<void> {
  // 接口只统计完整落在区间内的登记单，结束日外扩到所在周周日，兜住进行中的本周登记单
  try {
    const result = await service.crm.unsubmitted({
      startDate: hours.value.startDate,
      endDate: endOfWeek(hours.value.endDate),
    })
    unsubmitted.value = result.ok ? (result.data?.count ?? 0) : null
  } catch {
    unsubmitted.value = null
  }
}

/** 查任意区间的未提交送审工时；批量填工时弹窗按所选周查询。 */
export async function loadUnsubmittedBetween(
  startDay: string,
  endDay: string,
): Promise<UnsubmittedInfo | null> {
  try {
    const result = await service.crm.unsubmitted({ startDate: startDay, endDate: endDay })
    return result.ok ? (result.data ?? null) : null
  } catch {
    return null
  }
}

/** 提交送审工时记录；成功后后台刷新月账期红点。 */
export async function submitWorkHours(oids: string[]): Promise<CrmResult<number>> {
  const result = await service.crm.submitWorkHours(oids)
  if (result.ok) void loadUnsubmitted()
  return result
}

/** 标记任务完成；成功后后台刷新任务列表。 */
export async function completeTask(input: {
  oid: string
  otype: string
}): Promise<CrmResult<null>> {
  const result = await service.crm.completeTask(input)
  if (result.ok) void loadTasks()
  return result
}

export async function refreshAll(): Promise<void> {
  await Promise.all([loadSessionInfo(), loadTasks(), loadOvertime(), loadUnsubmitted()])
}

export async function loadWeekHours(
  startDay: string,
  endDay: string,
): Promise<CrmResult<WeekHoursInfo>> {
  return service.crm.weekHours({ startDay, endDay })
}

export async function submitFillHours(input: FillHoursInput): Promise<CrmResult<FillHoursResult>> {
  // 响应式对象是 Proxy，过不了 IPC 的结构化克隆（报 An object could not be cloned），
  // 跨进程前先解成纯数据。
  const payload: FillHoursInput = {
    startDay: input.startDay,
    endDay: input.endDay,
    items: input.items.map((item) => ({ ...item })),
    fallbackTasks: input.fallbackTasks?.map((task) => ({ ...task })),
  }
  const result = await service.crm.fillHours(payload)
  // 登记与标记完成都会改变远端状态，后台刷新任务列表
  if (result.ok) void loadTasks()
  return result
}
