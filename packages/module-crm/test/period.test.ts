import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { hoursPeriod, iterationPeriod } from '../src/renderer/period.ts'

describe('iterationPeriod（21 日 ~ 次月 20 日）', () => {
  test('21 日当天就是周期第一天', () => {
    assert.deepEqual(iterationPeriod('2026-03-21'), {
      startTime: '2026-03-21',
      endTime: '2026-04-20',
    })
  })

  test('20 日属于上一期，不是下一期', () => {
    assert.deepEqual(iterationPeriod('2026-03-20'), {
      startTime: '2026-02-21',
      endTime: '2026-03-20',
    })
  })

  test('跨年：1 月的 20 日仍在上一年的 12-21 ~ 01-20 区间内', () => {
    assert.deepEqual(iterationPeriod('2026-01-05'), {
      startTime: '2025-12-21',
      endTime: '2026-01-20',
    })
  })

  test('跨年：12 月 21 日起算，止于次年 1 月 20', () => {
    assert.deepEqual(iterationPeriod('2026-12-25'), {
      startTime: '2026-12-21',
      endTime: '2027-01-20',
    })
  })
})

describe('hoursPeriod（26 日 ~ 次月 25 日）', () => {
  test('26 日当天就是账期第一天', () => {
    assert.deepEqual(hoursPeriod('2026-03-26'), {
      startDate: '2026-03-26',
      endDate: '2026-04-25',
    })
  })

  test('25 日属于上一期', () => {
    assert.deepEqual(hoursPeriod('2026-03-25'), {
      startDate: '2026-02-26',
      endDate: '2026-03-25',
    })
  })

  test('二月的 25 日：起点落在 1 月 26 日', () => {
    assert.deepEqual(hoursPeriod('2026-02-25'), {
      startDate: '2026-01-26',
      endDate: '2026-02-25',
    })
  })

  test('两个口径不同：同一天在迭代周期与工时账期里起点不同', () => {
    const day = '2026-03-22'
    assert.equal(iterationPeriod(day).startTime, '2026-03-21')
    assert.equal(hoursPeriod(day).startDate, '2026-02-26')
  })
})
