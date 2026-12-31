import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildWorkItemTree, type WorkHourLineInput } from '../src/host/work-hour-payload.ts'

const line = (overrides: Partial<WorkHourLineInput> = {}): WorkHourLineInput => ({
  oid: 'task-1',
  otype: 'ty.inteplm.ipd.CTyPlanTask',
  name: '联调登录',
  parentOid: 'req-1',
  parentOtype: 'ty.inteplm.requirement.CTyRequirementMaster',
  parentName: '登录改造',
  scheduleStartDate: '2026-12-28',
  scheduleFinishDate: '2026-12-31',
  estimateHour: 16,
  registerHourSum: 6,
  taskHourOid: 'th-1',
  taskHourOtype: 'ty.inteplm.ipd.CTyTaskHour',
  batchOid: 'batch-1',
  completionrate: 50,
  workDescription: '',
  hours: 8,
  ...overrides,
})

/** 取树里第一个需求下的任务行，便于逐字段断言。 */
function firstTask(tree: unknown[]): Record<string, unknown> {
  const root = tree[0] as { workHourTaskDetails: Record<string, unknown>[] }
  return root.workHourTaskDetails[0]
}

describe('buildWorkItemTree（与站内登记弹窗 getWorkItemDetail 同一字段集）', () => {
  test('未开分摊：登记工时走 registerHour，行字段与站内一致，父节点是需求行', () => {
    const tree = buildWorkItemTree([line({ workDescription: '改了登录页' })], false)
    assert.deepEqual(tree, [
      {
        oid: 'req-1',
        otype: 'ty.inteplm.requirement.CTyRequirementMaster',
        name: '登录改造',
        parentOid: '',
        workHourTaskDetails: [
          {
            oid: 'task-1',
            otype: 'ty.inteplm.ipd.CTyPlanTask',
            name: '联调登录',
            scheduleStartDate: '2026-12-28',
            scheduleFinishDate: '2026-12-31',
            estimateHour: 16,
            registerHourSum: 6,
            taskHourOid: 'th-1',
            taskHourOtype: 'ty.inteplm.ipd.CTyTaskHour',
            parentOid: 'req-1',
            batchOid: 'batch-1',
            completionrate: 50,
            workDescription: '改了登录页',
            registerHour: 8,
            residueHour: 10,
            workHourTaskDetails: [],
          },
        ],
      },
    ])
  })

  test('开启加班分摊：发 normalHour 而不是 registerHour，后端此时不认 registerHour', () => {
    const node = firstTask(buildWorkItemTree([line()], true))
    assert.equal(node.normalHour, 8)
    assert.ok(!('registerHour' in node))
  })

  test('没有工作描述时，线上载荷里不带 workDescription 键', () => {
    const wire = JSON.parse(JSON.stringify(buildWorkItemTree([line()], false))) as unknown[]
    assert.ok(!('workDescription' in firstTask(wire)))
  })

  test('同一需求下的多个任务挂在同一个父节点下', () => {
    const tree = buildWorkItemTree([line(), line({ oid: 'task-2', name: '退出登录' })], false)
    assert.equal(tree.length, 1)
    const root = tree[0] as { workHourTaskDetails: Array<{ name: string }> }
    assert.deepEqual(root.workHourTaskDetails.map((row) => row.name), ['联调登录', '退出登录'])
  })
})
