/**
 * CRM 模块状态：远端数据走 remote（请求序号、在途复用、写后失效都在那里），
 * 这里只留界面自己的周期、排序与写操作。远端只读数据不进实体缓存（ADR 0008）。
 */
import { computed, ref } from 'vue'
import { service } from '@workbench/shell/data/service'
import { endOfWeek, toIsoDay } from '@workbench/contracts/date'
import type { StatusItem } from '@workbench/shell/shell/types'
import type {
  OpResult,
  CrmTask,
  FillHoursInput,
  FillHoursResult,
  HoursPeriod,
  IterationPeriod,
  UnsubmittedInfo,
  WeekHoursInfo,
} from '@workbench/contracts/types'
import { hoursMonthOptions, hoursPeriod, iterationOptions, iterationPeriod } from '@workbench/module-crm/renderer/period'
import { crmRemote } from './remote'

export const ITERATION_OPTIONS = iterationOptions()
export const HOURS_OPTIONS = hoursMonthOptions()

export const iterationAnchor = ref(ITERATION_OPTIONS[0]?.value ?? toIsoDay(new Date()))
export const hoursAnchor = ref(HOURS_OPTIONS[0]?.value ?? toIsoDay(new Date()))

export const iteration = computed<IterationPeriod>(() => iterationPeriod(iterationAnchor.value))
export const hours = computed<HoursPeriod>(() => hoursPeriod(hoursAnchor.value))

/** 远端数据原样转出：视图仍从模块状态读，不直接认识 remote。 */
export const {
  tasks,
  tasksLoading,
  tasksError,
  overtime,
  overtimeLoading,
  overtimeError,
  unsubmitted,
  sessionInfo,
} = crmRemote

export const overtimeTotalHour = computed<string | null>(() => {
  const summary = overtime.value
  return summary ? String(Math.round((summary.totalMinutes / 60) * 10) / 10) : null
})
export const unfinishedTaskCount = computed(() => tasks.value.filter((task) => !task.done).length)
export const needsSetup = computed(
  () => sessionInfo.value !== null && !sessionInfo.value.hasCredentials,
)

/** 模块状态栏条目：未完成任务与加班时长。 */
export const status = computed<StatusItem[]>(() => [
  { text: unfinishedTaskCount.value + ' 个未完成任务' },
  {
    text:
      overtimeTotalHour.value !== null ? '加班 ' + overtimeTotalHour.value + ' h' : '加班待同步',
    tone: 'muted',
  },
])

// ── 任务表排序 ──────────────────────────────────────────
/** default 是数据层顺序：未完成置顶、进行中置前，其余按编号。 */
export const taskSort = ref<{ key: 'default' | 'number' | 'planStart'; order: 'asc' | 'desc' }>({
  key: 'default',
  order: 'asc',
})

/** 点表头三态切换：换列从升序开始，同列升 → 降 → 回默认。 */
export function toggleTaskSort(key: 'number' | 'planStart'): void {
  const sort = taskSort.value
  if (sort.key !== key) taskSort.value = { key, order: 'asc' }
  else if (sort.order === 'asc') taskSort.value = { key, order: 'desc' }
  else taskSort.value = { key: 'default', order: 'asc' }
}

export const sortedTasks = computed<CrmTask[]>(() => {
  const { key, order } = taskSort.value
  if (key === 'default') return tasks.value
  const dir = order === 'asc' ? 1 : -1
  const rows = [...tasks.value]
  if (key === 'number')
    return rows.sort(
      (a, b) => dir * a.objectNumber.localeCompare(b.objectNumber, 'zh-CN', { numeric: true }),
    )
  // 计划工期按开始时间排；没填开始时间的行始终垫底，不参与方向
  return rows.sort((a, b) => {
    if (!a.planStart && !b.planStart) return 0
    if (!a.planStart) return 1
    if (!b.planStart) return -1
    return dir * a.planStart.localeCompare(b.planStart)
  })
})

// ── 加载 ────────────────────────────────────────────────
export function loadSessionInfo(): Promise<void> {
  return crmRemote.loadSession()
}

export function loadTasks(): Promise<void> {
  return crmRemote.loadTasks(iteration.value)
}

export function loadOvertime(): Promise<void> {
  return crmRemote.loadOvertime(hours.value)
}

export function loadUnsubmitted(): Promise<void> {
  // 接口只统计完整落在区间内的登记单，结束日外扩到所在周周日，兜住进行中的本周登记单
  return crmRemote.loadUnsubmitted({
    startDate: hours.value.startDate,
    endDate: endOfWeek(hours.value.endDate),
  })
}

/** 查任意区间的未提交送审工时；批量填工时弹窗按所选周查询。 */
export function loadUnsubmittedBetween(
  startDay: string,
  endDay: string,
): Promise<UnsubmittedInfo | null> {
  return crmRemote.unsubmittedBetween({ startDate: startDay, endDate: endDay })
}

/** 提交送审工时记录；成功后只声明失效范围，刷新交给远端。 */
export async function submitWorkHours(oids: string[]): Promise<OpResult<number>> {
  const result = await service.crm.submitWorkHours(oids)
  if (result.ok) crmRemote.invalidateUnsubmitted()
  return result
}

/** 标记任务完成；成功后刷新任务列表。 */
export async function completeTask(input: { oid: string; otype: string }): Promise<OpResult<null>> {
  const result = await service.crm.completeTask(input)
  if (result.ok) crmRemote.invalidateTasks()
  return result
}

export async function refreshAll(): Promise<void> {
  await Promise.all([loadSessionInfo(), loadTasks(), loadOvertime(), loadUnsubmitted()])
}

/** 本会话有没有拿到过一轮 CRM 数据：数据就在远端模块里，有值就不再自动请求。 */
export const crmLoaded = computed(
  () => tasks.value.length > 0 || overtime.value !== null || unsubmitted.value !== null,
)

/**
 * 进页面时的缓存优先加载：没有数据才发请求。
 * 已确认缺凭证的会话连登录态也不再重复探测；
 * 手动刷新、切换周期与写操作后的后台刷新不受限。
 */
export async function ensureCrmData(): Promise<void> {
  if (crmLoaded.value || needsSetup.value) return
  await loadSessionInfo()
  if (needsSetup.value) return
  await Promise.all([loadTasks(), loadOvertime(), loadUnsubmitted()])
}

export async function loadWeekHours(
  startDay: string,
  endDay: string,
): Promise<OpResult<WeekHoursInfo>> {
  return service.crm.weekHours({ startDay, endDay })
}

export async function submitFillHours(input: FillHoursInput): Promise<OpResult<FillHoursResult>> {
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
  if (result.ok) crmRemote.invalidateTasks()
  return result
}
