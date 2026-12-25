/** CRM 的两个账期：迭代周期（21~20）与工时月账期（26~25），两者不能混用。 */
import { parseDay, shortDay, startOfWeek, toIsoDay } from '@workbench/contracts/date'
import type { HoursPeriod, IterationPeriod } from '@workbench/contracts/types'

/** 锚点日所在迭代周期：21 日及以后从本月 21 起算，20 日及以前从上月 21 起算。 */
export function iterationPeriod(anchorDay: string): IterationPeriod {
  const anchor = parseDay(anchorDay)
  const shift = anchor.getDate() > 20 ? 0 : -1
  return {
    startTime: toIsoDay(new Date(anchor.getFullYear(), anchor.getMonth() + shift, 21)),
    endTime: toIsoDay(new Date(anchor.getFullYear(), anchor.getMonth() + shift + 1, 20)),
  }
}

/** 锚点日所在工时月：26 日及以后从本月 26 起算，25 日及以前从上月 26 起算。 */
export function hoursPeriod(anchorDay: string): HoursPeriod {
  const anchor = parseDay(anchorDay)
  const shift = anchor.getDate() > 25 ? 0 : -1
  return {
    startDate: toIsoDay(new Date(anchor.getFullYear(), anchor.getMonth() + shift, 26)),
    endDate: toIsoDay(new Date(anchor.getFullYear(), anchor.getMonth() + shift + 1, 25)),
  }
}

export interface PeriodOption {
  value: string
  label: string
}

/**
 * 最近几个迭代周期选项：第 0 项恒为今天所在的周期，再逐月往前。
 * 锚点取各期首日（21 日），不能用固定日（如 9 日），否则每月 21 日后当前周期会跌出选项。
 */
export function iterationOptions(count = 6): PeriodOption[] {
  const start = parseDay(iterationPeriod(toIsoDay(new Date())).startTime)
  const options: PeriodOption[] = []
  for (let i = 0; i < count; i++) {
    const anchor = toIsoDay(new Date(start.getFullYear(), start.getMonth() - i, 21))
    const period = iterationPeriod(anchor)
    options.push({
      value: anchor,
      label: shortDay(period.startTime) + ' ~ ' + shortDay(period.endTime),
    })
  }
  return options
}

/** 最近几个工时月账期选项：第 0 项恒为今天所在的账期，再逐月往前。锚点取各期首日（26 日）。 */
export function hoursMonthOptions(count = 6): PeriodOption[] {
  const start = parseDay(hoursPeriod(toIsoDay(new Date())).startDate)
  const options: PeriodOption[] = []
  for (let i = 0; i < count; i++) {
    const anchor = toIsoDay(new Date(start.getFullYear(), start.getMonth() - i, 26))
    const period = hoursPeriod(anchor)
    options.push({
      value: anchor,
      label: shortDay(period.startDate) + ' ~ ' + shortDay(period.endDate),
    })
  }
  return options
}

/** 最近几周（周一 ~ 周日）的选项；value 为周一的日期。 */
export function weekOptions(count = 8): PeriodOption[] {
  const monday = parseDay(startOfWeek(toIsoDay(new Date())))
  const options: PeriodOption[] = []
  for (let i = 0; i < count; i++) {
    const start = new Date(monday)
    start.setDate(start.getDate() - 7 * i)
    const startIso = toIsoDay(start)
    const endIso = toIsoDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6))
    options.push({ value: startIso, label: shortDay(startIso) + ' ~ ' + shortDay(endIso) })
  }
  return options
}
