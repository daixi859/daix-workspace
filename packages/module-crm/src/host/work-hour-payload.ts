/**
 * 工时登记载荷（需求 → workHourTaskDetails）。
 * 字段集与 PLM 站内登记弹窗的 getWorkItemDetail 一致：update 时少传一个字段，后端就可能把站内已填的值清空。
 */

/** 一行要写进登记单的任务；parent* 是所属需求（或项目），hours 是本周登记工时（小时，绝对值）。 */
export interface WorkHourLineInput {
  oid: string
  otype: string
  name: string
  parentOid: string
  parentOtype: string
  parentName: string
  scheduleStartDate: string
  scheduleFinishDate: string
  estimateHour: number
  registerHourSum: number
  taskHourOid: string | null
  taskHourOtype: string | null
  batchOid: string | null
  completionrate: number
  /** 站内已填的工作描述；为空时不带这个键。 */
  workDescription: string
  hours: number
}

/**
 * allocated（工时配置的「加班分摊」）开启时，登记工时要拆成 normalHour/overtimeHour 发送，
 * 此时后端不认 registerHour——与站内登记弹窗同一口径。
 */
export function buildWorkItemTree(rows: WorkHourLineInput[], allocated: boolean): unknown[] {
  const byParent = new Map<string, { parentOtype: string; parentName: string; tasks: unknown[] }>()
  for (const row of rows) {
    let bucket = byParent.get(row.parentOid)
    if (!bucket) {
      bucket = { parentOtype: row.parentOtype, parentName: row.parentName, tasks: [] }
      byParent.set(row.parentOid, bucket)
    }
    bucket.tasks.push({
      oid: row.oid,
      otype: row.otype,
      name: row.name,
      scheduleStartDate: row.scheduleStartDate,
      scheduleFinishDate: row.scheduleFinishDate,
      estimateHour: row.estimateHour,
      registerHourSum: row.registerHourSum,
      taskHourOid: row.taskHourOid,
      taskHourOtype: row.taskHourOtype,
      parentOid: row.parentOid,
      batchOid: row.batchOid,
      completionrate: row.completionrate,
      // 没有描述就不带键，和站内 pick 的结果一致（JSON 序列化会丢掉 undefined）
      workDescription: row.workDescription || undefined,
      ...(allocated ? { normalHour: row.hours } : { registerHour: row.hours }),
      residueHour: row.estimateHour - row.registerHourSum,
      workHourTaskDetails: [],
    })
  }
  return Array.from(byParent.entries()).map(([oid, value]) => ({
    oid,
    otype: value.parentOtype,
    name: value.parentName,
    parentOid: '',
    workHourTaskDetails: value.tasks,
  }))
}
