/** CRM 迭代任务：计划开始时间落在迭代周期（每月 21 日 ~ 次月 20 日）内的「我的」任务。 */
import type { CrmTask, IterationPeriod } from '@shared/types'
import { CrmError, crmRequest } from './crm-client'
import { numValue, textValue, todayIso } from './day'

const PLAN_NODE_TYPE = 'ty.inteplm.ipd.CTyPlanNode'
const TASK_TYPE = 'ty.inteplm.ipd.CTyPlanTask'
const TASK_TYPES = [PLAN_NODE_TYPE, TASK_TYPE]

interface TypeInfo {
  typeOid: string
  typeInthid: string
  otype: string
  name: string
  displayName: string
}

interface RawTaskRow {
  oid?: unknown
  otype?: unknown
  name?: unknown
  lifecyclestagekeyName?: unknown
  estimatestartdate?: unknown
  estimateenddate?: unknown
  estimatehour?: unknown
  actualhour?: unknown
  extAttrMapForSearch?: {
    projectOrRequirementRef?: {
      oid?: unknown
      otype?: unknown
      objectNumber?: unknown
      name?: unknown
    }
  } | null
}

async function getTypeList(types: readonly string[]): Promise<TypeInfo[]> {
  // 类型接口返回的原始字段是 inthid / oid，查询接口要的是 typeInthid / typeOid，必须显式改名
  const map = await crmRequest<
    Record<
      string,
      { oid?: unknown; inthid?: unknown; otype?: unknown; name?: unknown; displayName?: unknown }
    >
  >('POST', '/basic/rest/v1/type/batchQueryTypeByTypeDefName', types)
  const list: TypeInfo[] = []
  if (map === null || typeof map !== 'object') return list
  for (const key of types) {
    const raw = map[key]
    if (!raw) continue
    const typeInthid = textValue(raw.inthid)
    const typeOid = textValue(raw.oid)
    if (!typeInthid || !typeOid) continue
    list.push({
      typeOid,
      typeInthid,
      otype: textValue(raw.otype),
      name: textValue(raw.name),
      displayName: textValue(raw.displayName),
    })
  }
  return list
}

export async function fetchIterationTasks(period: IterationPeriod): Promise<CrmTask[]> {
  const typeList = await getTypeList(TASK_TYPES)
  if (typeList.length === 0) throw new CrmError('未取到任务类型元数据，无法查询迭代任务')
  // 条件里只用「任务」类型；万一它缺失，退回全部类型而不是退化成空列表
  const taskOnly = typeList.filter((item) => item.typeInthid === TASK_TYPE)
  const taskTypeList = taskOnly.length > 0 ? taskOnly : typeList
  const condition = {
    keyDate: Date.now(),
    propertyName: 'startDate',
    symbol: '=',
    symbolList: [
      { label: '时间范围', value: '=' },
      { label: '天数范围', value: 'day' },
    ],
    startTime: period.startTime,
    endTime: period.endTime,
    constraintInfo: {
      displayName: '计划开始时间',
      propertyType: 'Time',
      propertyName: 'startDate',
      typeNames: '任务',
      typeList: taskTypeList,
      selectType: '',
      ignoreCase: false,
      referenceType: [],
      foreignType: '',
      empty: true,
      classification: false,
      iba: false,
    },
    displayValueName: '',
    copyPropertyName: 'startDate',
    attrDefOid: '',
    propertyType: 'Time',
    multivalued: false,
    showSymbol: true,
    typeList: taskTypeList,
    ibaDefOid: '',
    ibaDefOtype: '',
    attrDefOtype: '',
    classificationOid: '',
    ignoreCase: '',
  }
  const result = await crmRequest<{ list?: RawTaskRow[] } | null>(
    'POST',
    '/ipd/rest/v1/plantask/queryMyOwnerPlanTask',
    {
      pageNum: 1,
      pageSize: 99999999,
      sorts: {},
      conditionGroups: [{ conditionJoint: 'or', conditions: [condition] }],
      conditionJoint: 'and',
      typeList,
      needEmptyCondition: true,
    },
  )
  const rows = result?.list ?? []
  const today = todayIso()
  const tasks = rows.map((row) => {
    const ref = row.extAttrMapForSearch?.projectOrRequirementRef
    const planStart = textValue(row.estimatestartdate).slice(0, 10)
    const planEnd = textValue(row.estimateenddate).slice(0, 10)
    const lifecycle = textValue(row.lifecyclestagekeyName) || '未完成'
    return {
      oid: textValue(row.oid),
      otype: textValue(row.otype) || 'ty.inteplm.ipd.CTyPlanTask',
      objectNumber: textValue(ref?.objectNumber),
      name: textValue(ref?.name) || textValue(row.name),
      refOid: textValue(ref?.oid),
      refOtype: textValue(ref?.otype),
      refName: textValue(ref?.name),
      lifecycle,
      done: lifecycle === '已完成',
      planStart,
      planEnd,
      current: Boolean(planStart && planEnd && today >= planStart && today <= planEnd),
      estimatehour: numValue(row.estimatehour),
      actualhour: numValue(row.actualhour),
    }
  })
  // 未完成置顶，进行中再置前，其余按编号排
  return tasks.sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      Number(b.current) - Number(a.current) ||
      a.objectNumber.localeCompare(b.objectNumber),
  )
}
