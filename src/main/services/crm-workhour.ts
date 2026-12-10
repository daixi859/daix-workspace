/** CRM 工时登记：周登记单的查询与写入。 */
import type {
  CrmTask,
  FillHoursInput,
  FillHoursResult,
  FillHoursResultItem,
  UnsubmittedInfo,
  WeekHoursInfo,
  WorkHourTask,
} from '@shared/types'
import { PLAN_TASK_OTYPE } from '@shared/types'
import { crmRequest } from './crm-client'
import { numValue, parseDay, textValue } from './day'

const REGISTER_TYPE = { typeInthid: 'ty.inteplm.ipd.CTyWorkHourRegister', displayName: '工时登记' }
const TASK_OTYPE = PLAN_TASK_OTYPE
const REQUIREMENT_OTYPE = 'ty.inteplm.requirement.CTyRequirementMaster'

interface RawWeekGroup {
  oid?: unknown
  name?: unknown
  identifierDisplayName?: unknown
  workHourTaskDetails?: RawTaskLine[] | null
}

interface RawTaskLine {
  oid?: unknown
  otype?: unknown
  name?: unknown
  scheduleStartDate?: unknown
  scheduleFinishDate?: unknown
  estimateHour?: unknown
  registerHourSum?: unknown
  registerHour?: unknown
  taskHourOid?: unknown
  taskHourOtype?: unknown
  batchOid?: unknown
  completionrate?: unknown
  taskState?: unknown
  parentOid?: unknown
  parentName?: unknown
}

type RegisterLine = RawTaskLine & { oid: string }

interface TaskPayload {
  oid: string
  otype: string
  name: string
  parentOid: string
  parentName: string
  scheduleStartDate: string
  scheduleFinishDate: string
  estimateHour: number
  registerHourSum: number
  taskHourOid: string | null
  taskHourOtype: string | null
  batchOid: string | null
  completionrate: number
}

interface RegisterRow {
  oid: string
  workTime: string
  workContent: string
}

function mapTaskLine(line: RawTaskLine, group: RawWeekGroup | null): WorkHourTask {
  return {
    oid: textValue(line.oid),
    name: textValue(line.name),
    parentOid: textValue(line.parentOid) || textValue(group?.oid),
    parentName: textValue(line.parentName) || textValue(group?.name),
    number: textValue(group?.identifierDisplayName).split(',')[0] ?? '',
    scheduleStartDate: textValue(line.scheduleStartDate),
    scheduleFinishDate: textValue(line.scheduleFinishDate),
    estimateHour: numValue(line.estimateHour),
    registerHourSum: numValue(line.registerHourSum),
    registerHour: numValue(line.registerHour),
    completionrate: numValue(line.completionrate),
    taskState: textValue(line.taskState),
  }
}

/**
 * 查周登记单列表（workTime 形如 2026-12-07~2026-12-13），避免重复建单。
 * 先按区间精确匹配；匹配不到时容忍首日相差一天，防止 CRM 用周日起点之类的写法时
 * 明明有单却认不出来，进而又建一张，让「替换」退化成「新增」。
 */
async function findWeekRegister(startDay: string, endDay: string): Promise<RegisterRow | null> {
  const want = startDay + '~' + endDay
  const startMs = parseDay(startDay).getTime()
  // 列表按时间倒序，翻两页足以覆盖近两年的周登记单
  for (const pageNum of [1, 2]) {
    const json = await crmRequest<{ list?: Array<Record<string, unknown>> | null }>(
      'POST',
      '/ipd/rest/v1/workHour/getWorkHourRegisterList',
      { pageNum, pageSize: 100, typeList: [REGISTER_TYPE] },
    )
    const list = json?.list ?? []
    let match = list.find((item) => textValue(item.workTime) === want)
    if (!match) {
      match = list.find((item) => {
        const start = textValue(item.workTime).split('~')[0]
        if (!start) return false
        const diff = Math.abs(parseDay(start).getTime() - startMs)
        return !Number.isNaN(diff) && diff <= 86400000
      })
    }
    if (match) {
      return {
        oid: textValue(match.oid),
        workTime: textValue(match.workTime) || want,
        workContent: textValue(match.workContent),
      }
    }
    if (list.length < 100) break
  }
  return null
}

/** 登记单详情（扁平任务行），是判断「任务是否已有工时行」的可靠来源。 */
async function getRegisterDetail(registerOid: string): Promise<RegisterLine[]> {
  const json = await crmRequest<{ workItemDetails?: RawWeekGroup[] | null } | null>(
    'GET',
    '/ipd/rest/v1/workHour/getWorkHourRegister?oid=' + encodeURIComponent(registerOid),
  )
  const lines: RegisterLine[] = []
  for (const group of json?.workItemDetails ?? []) {
    for (const line of group.workHourTaskDetails ?? []) {
      if (typeof line.oid === 'string') {
        lines.push({ ...line, oid: line.oid, parentOid: group.oid, parentName: group.name })
      }
    }
  }
  return lines
}

async function fetchWeekTaskGroups(
  startDay: string,
  endDay: string,
): Promise<RawWeekGroup[] | null> {
  return crmRequest<RawWeekGroup[] | null>(
    'POST',
    '/ipd/rest/v1/workHour/queryTaskByWorkItemType',
    {
      startTime: startDay + ' 00:00:00',
      finishTime: endDay + ' 23:59:59',
      workItemType: 'requirement',
    },
  )
}

/** 把周任务树拍平成「行 + 所属分组」，查询与写入两处共用。 */
function flattenWeekTasks(
  groups: RawWeekGroup[] | null,
): Array<{ line: RawTaskLine; group: RawWeekGroup | null }> {
  const rows: Array<{ line: RawTaskLine; group: RawWeekGroup | null }> = []
  for (const group of groups ?? []) {
    for (const line of group.workHourTaskDetails ?? []) {
      if (textValue(line.oid)) rows.push({ line, group })
    }
  }
  return rows
}

/** 一周内的填报状态：queryTaskByWorkItemType 的树拍平，再用登记单详情校准行值。 */
export async function fetchWeekHours(startDay: string, endDay: string): Promise<WeekHoursInfo> {
  const groups = await fetchWeekTaskGroups(startDay, endDay)
  const tasks: WorkHourTask[] = []
  for (const row of flattenWeekTasks(groups)) tasks.push(mapTaskLine(row.line, row.group))
  const register = await findWeekRegister(startDay, endDay)
  let registerOid: string | null = null
  if (register) {
    registerOid = register.oid
    const lineMap = new Map<string, RegisterLine>()
    for (const line of await getRegisterDetail(register.oid)) lineMap.set(line.oid, line)
    for (const task of tasks) {
      const line = lineMap.get(task.oid)
      if (!line) continue
      task.registerHour = numValue(line.registerHour)
      task.registerHourSum = numValue(line.registerHourSum)
    }
  }
  return { startDay, endDay, registerOid, tasks }
}

/** 组装站内工时登记的树形载荷（需求 → workHourTaskDetails）。 */
function buildWorkItemTree(rows: Array<{ payload: TaskPayload; registerHour: number }>): unknown[] {
  const byParent = new Map<string, { parentName: string; tasks: unknown[] }>()
  for (const { payload, registerHour } of rows) {
    let bucket = byParent.get(payload.parentOid)
    if (!bucket) {
      bucket = { parentName: payload.parentName, tasks: [] }
      byParent.set(payload.parentOid, bucket)
    }
    bucket.tasks.push({
      oid: payload.oid,
      otype: TASK_OTYPE,
      name: payload.name,
      scheduleStartDate: payload.scheduleStartDate,
      scheduleFinishDate: payload.scheduleFinishDate,
      estimateHour: payload.estimateHour,
      registerHourSum: payload.registerHourSum,
      taskHourOid: payload.taskHourOid,
      taskHourOtype: payload.taskHourOtype,
      parentOid: payload.parentOid,
      batchOid: payload.batchOid,
      completionrate: payload.completionrate,
      registerHour,
      residueHour: payload.estimateHour - payload.registerHourSum,
      workHourTaskDetails: [],
    })
  }
  return Array.from(byParent.entries()).map(([oid, value]) => ({
    oid,
    otype: REQUIREMENT_OTYPE,
    name: value.parentName,
    parentOid: '',
    workHourTaskDetails: value.tasks,
  }))
}

/**
 * 把工时写进周登记单（幂等）：无单建单、已有工时行走 update、无行走 add；
 * 成功后按需把任务标记为已完成。
 * 语义与 CRM 的周登记单一致：传入的是该任务本周的登记工时（绝对值），直接替换行值，不累加。
 */
export async function fillWorkHours(input: FillHoursInput): Promise<FillHoursResult> {
  const items = input.items.filter((item) => item.hours > 0)
  const results: FillHoursResultItem[] = []
  if (!items.length) return { mode: 'none', items: [] }

  const register = await findWeekRegister(input.startDay, input.endDay)
  const registerOid = register ? register.oid : null
  const lineMap = new Map<string, RegisterLine>()
  if (registerOid) {
    for (const line of await getRegisterDetail(registerOid)) lineMap.set(line.oid, line)
  }
  // 重拉周任务，载荷字段用最新值（弹窗停留期间数据可能变化）
  const groups = await fetchWeekTaskGroups(input.startDay, input.endDay)
  const taskMap = new Map<string, { line: RawTaskLine; group: RawWeekGroup | null }>()
  for (const row of flattenWeekTasks(groups)) taskMap.set(textValue(row.line.oid), row)

  const fallbackMap = new Map<string, CrmTask>()
  for (const task of input.fallbackTasks ?? []) fallbackMap.set(task.oid, task)

  const prepared: Array<{ payload: TaskPayload; registerHour: number }> = []
  for (const item of items) {
    const found = taskMap.get(item.taskId)
    const line = lineMap.get(item.taskId) ?? null
    const raw = line ?? (found ? found.line : null)
    const fallback = fallbackMap.get(item.taskId)
    if (!raw && !fallback) {
      results.push({
        taskId: item.taskId,
        name: '',
        status: 'skipped',
        message: '任务不在本周填报范围内',
      })
      continue
    }
    const group = found ? found.group : null
    let payload: TaskPayload
    if (raw) {
      const task = mapTaskLine(raw, group)
      payload = {
        oid: task.oid,
        otype: textValue(raw.otype) || TASK_OTYPE,
        name: task.name,
        parentOid: line ? textValue(line.parentOid) || task.parentOid : task.parentOid,
        parentName: line ? textValue(line.parentName) || task.parentName : task.parentName,
        scheduleStartDate: task.scheduleStartDate,
        scheduleFinishDate: task.scheduleFinishDate,
        estimateHour: task.estimateHour,
        registerHourSum: task.registerHourSum,
        // 只认登记单详情：queryTaskByWorkItemType 的 taskHourOid 会滞后（参考实现明确弃用），
        // 用它会把这个周该新增的行误判成 update。
        taskHourOid: line && typeof line.taskHourOid === 'string' ? line.taskHourOid : null,
        taskHourOtype: line && typeof line.taskHourOtype === 'string' ? line.taskHourOtype : null,
        batchOid: registerOid,
        completionrate: task.completionrate,
      }
    } else if (fallback) {
      // 任务不在本周调度：用迭代任务行 + 需求引用构造登记树节点（与周登记单的树形载荷同构）
      payload = {
        oid: fallback.oid,
        otype: fallback.otype || TASK_OTYPE,
        name: fallback.name,
        parentOid: fallback.refOid,
        parentName: fallback.refName || fallback.name,
        scheduleStartDate: fallback.planStart,
        scheduleFinishDate: fallback.planEnd,
        estimateHour: fallback.estimatehour,
        registerHourSum: fallback.actualhour,
        taskHourOid: null,
        taskHourOtype: null,
        batchOid: registerOid,
        completionrate: 0,
      }
    } else {
      continue
    }
    prepared.push({ payload, registerHour: item.hours })
    results.push({
      taskId: item.taskId,
      name: payload.name,
      status: 'filled',
      message: '登记 ' + item.hours + 'h',
    })
  }

  let mode: FillHoursResult['mode'] = 'none'
  if (prepared.length > 0) {
    if (!registerOid) {
      await crmRequest('POST', '/ipd/rest/v1/workHour/createWorkHourRegister', {
        workItemType: 'requirement',
        startTime: input.startDay + ' 00:00:00',
        finishTime: input.endDay + ' 23:59:59',
        workItemDetails: buildWorkItemTree(prepared),
      })
      mode = 'create'
    } else {
      const withLine = prepared.filter((row) => row.payload.taskHourOid !== null)
      const withoutLine = prepared.filter((row) => row.payload.taskHourOid === null)
      const workHourUpdates: Array<{ operationType: string; workItemDetails: unknown[] }> = []
      if (withLine.length > 0) {
        workHourUpdates.push({
          operationType: 'update',
          workItemDetails: buildWorkItemTree(withLine),
        })
      }
      if (withoutLine.length > 0) {
        workHourUpdates.push({
          operationType: 'add',
          workItemDetails: buildWorkItemTree(withoutLine),
        })
      }
      // 工作内容：登记单已有内容、任务名与备注合并，避免覆盖站内手写内容
      const names = String(register?.workContent ?? '')
        .split(';')
        .map((part) => part.trim())
        .filter(Boolean)
      for (const row of prepared) {
        if (!names.includes(row.payload.name)) names.push(row.payload.name)
      }
      await crmRequest('POST', '/ipd/rest/v1/workHour/updateWorkHourRegister', {
        oid: registerOid,
        workContent: names.join(';'),
        workHourUpdates,
      })
      mode = 'update'
    }
    // 只有填写调用成功（或幂等跳过）才标记完成，防止工时没进去却标完成
    for (const item of items) {
      if (!item.complete) continue
      const entry = results.find((result) => result.taskId === item.taskId)
      if (!entry || entry.status !== 'filled') continue
      try {
        await completeTask(item.taskId)
        entry.status = 'completed'
        entry.message = '已登记并标记完成'
      } catch (error) {
        entry.status = 'failed'
        entry.message =
          '已登记但标记完成失败：' + (error instanceof Error ? error.message : String(error))
      }
    }
  }
  return { mode, items: results }
}

/** 标记任务为已完成（字段名 compelteSate 是接口本身的拼写）。 */
export async function completeTask(oid: string, otype = TASK_OTYPE): Promise<void> {
  await crmRequest('POST', '/ipd/rest/v1/plantask/completeTask', {
    identifier: { oid, otype },
    compelteSate: 'COMPLETED',
  })
}

/** 区间内未提交送审的工时记录：条数与待送审 oid（站内提交按钮红点同款）。 */
export async function fetchUnsubmitted(startDate: string, endDate: string): Promise<UnsubmittedInfo> {
  const json = await crmRequest<{ count?: unknown; oids?: unknown } | null>(
    'POST',
    '/ipd/rest/v1/workHour/getNoStartWorkHour',
    {
      startTime: startDate + ' 00:00:00',
      finishTime: endDate + ' 23:59:59',
      keyword: '',
      baseObjectList: [],
    },
  )
  const oids = Array.isArray(json?.oids) ? json.oids.map(textValue).filter(Boolean) : []
  return { count: numValue(json?.count), oids }
}

/** 提交送审：把工时记录批量发起审批流程（站内「提交」同款）。返回提交条数。 */
export async function submitWorkHours(oids: string[]): Promise<number> {
  const list = oids.map(textValue).filter(Boolean)
  if (list.length === 0) return 0
  const json = await crmRequest<unknown>(
    'POST',
    '/ipd/rest/v1/workHourReview/batchCreateFlow',
    { oids: list },
  )
  // 站内把响应数字当「已提交条数」展示；缺省时按入参条数计
  const num = typeof json === 'number' ? json : Number(json)
  return Number.isFinite(num) && num > 0 ? num : list.length
}
