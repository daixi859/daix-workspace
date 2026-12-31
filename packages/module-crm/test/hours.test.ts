import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { hoursLocked } from '../src/renderer/hours.ts'
import type { WorkHourTask } from '@workbench/contracts/types'

const line = (state: string): WorkHourTask => ({
  oid: 't',
  name: '',
  parentOid: '',
  parentName: '',
  number: '',
  scheduleStartDate: '',
  scheduleFinishDate: '',
  estimateHour: 0,
  registerHourSum: 0,
  registerHour: 0,
  completionrate: 0,
  taskState: 'completed',
  state,
})

describe('hoursLocked（能否改工时看工时记录状态，不看任务是否完成）', () => {
  test('审批中、已审定的记录锁定；驳回、未送审、没有登记行都可填', () => {
    assert.equal(hoursLocked(line('review')), true)
    assert.equal(hoursLocked(line('complete')), true)
    assert.equal(hoursLocked(line('reject')), false)
    assert.equal(hoursLocked(line('')), false)
    assert.equal(hoursLocked(null), false)
  })
})
