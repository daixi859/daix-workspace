/** 工时的进度口径：两个填工时弹窗共用，避免同一套算式写两遍且口径漂移。 */
import type { CrmTask, WorkHourTask } from '@workbench/contracts/types'

export interface HoursProgress {
  /** 预估工时，取本周行与任务两者较大值。 */
  estimate: number
  /** 已填工时：历史提交 + 本周登记，与任务实际工时取较大者。 */
  filled: number
  /** 本周登记行的行值。 */
  rowValue: number
  /** 距预估还差多少，已扣掉本周登记的部分。 */
  remaining: number
  /** 建议填入的本周行值：预估扣掉已提交的历史工时，供「填预估」使用。 */
  target: number
}

/** 工时能否修改只看工时记录自身的状态（站内对 review/complete 禁编），不看任务是否已完成。 */
export function hoursLocked(line: WorkHourTask | null): boolean {
  return line?.state === 'review' || line?.state === 'complete'
}

/**
 * 已填 = max(历史已提交 + 本周行值, 任务实际工时)。
 * 任务的实际工时（actualhour）本身已包含本周已登记的部分，所以不能再单独加一次行值，
 * 否则进行中的任务会被重复计算，剩余偏低、按预估补填时少填。
 * registerHourSum 在登记单里常常是 0（未审批口径），不能单独拿来当「已填」。
 *
 * 提交是替换语义，所以「填预估」要填的是本周应登记总额 = 预估 − 历史已提交；
 * 直接填总预估会让「历史 + 本周」超过预估。
 */
export function hoursProgress(line: WorkHourTask | null, task: CrmTask | null): HoursProgress {
  const estimate = Math.max(line ? line.estimateHour : 0, task ? task.estimatehour : 0)
  const committed = line ? line.registerHourSum : 0
  const rowValue = line ? line.registerHour : 0
  const actual = task ? task.actualhour : 0
  const filled = Math.max(committed + rowValue, actual)
  const remaining = Math.max(0, Math.round((estimate - filled) * 10) / 10)
  const target = Math.max(0, Math.round((estimate - committed) * 10) / 10)
  return { estimate, filled, rowValue, remaining, target }
}
