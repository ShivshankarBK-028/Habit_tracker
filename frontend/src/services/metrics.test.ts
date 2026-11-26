import assert from 'node:assert/strict'
import test from 'node:test'
import type { Habit } from '../types/models.ts'
import { dateFromToday, dateRange, habitCompletion, isScheduled, localDate, statusFor, streakFor } from './metrics.ts'

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'test-habit', name: 'Test', description: '', category: 'Personal', type: 'positive',
    frequency: 'daily', days: [], target: '', startDate: '2024-01-01', logs: {}, ...overrides,
  }
}

test('weekday schedules count only weekday opportunities and skipped days are not completions', () => {
  const value = habit({ frequency: 'weekdays' })
  const dates = dateRange('2024-05-06', '2024-05-12')
  for (const [index, date] of dates.entries()) {
    if ([0, 2, 4].includes(index)) value.logs[date] = { date, status: 'completed', note: '' }
    else if (index === 1) value.logs[date] = { date, status: 'skipped', note: '' }
  }
  const result = habitCompletion(value, dates[0], dates.at(-1)!)
  assert.equal(result.scheduled, 5)
  assert.equal(result.complete, 3)
  assert.equal(result.percent, 60)
})

test('unlogged negative habits remain pending rather than successful', () => {
  const value = habit({ type: 'negative', startDate: localDate() })
  assert.equal(statusFor(value, localDate()), 'pending')
  assert.equal(habitCompletion(value, localDate(), localDate()).percent, 0)
})

test('skipped scheduled days break streaks while longest and total retain prior successes', () => {
  const value = habit({ startDate: dateFromToday(-5) })
  for (const [offset, status] of [[-5, 'completed'], [-4, 'completed'], [-3, 'skipped'], [-2, 'completed'], [-1, 'completed']] as const) {
    const date = dateFromToday(offset)
    value.logs[date] = { date, status, note: '' }
  }
  assert.deepEqual(streakFor(value), { current: 2, longest: 2, total: 4 })
})

test('unscheduled weekend days do not interrupt a weekday streak', () => {
  const value = habit({ frequency: 'weekdays', startDate: dateFromToday(-9) })
  const dates = dateRange(value.startDate, localDate())
  for (const date of dates) if (isScheduled(value, date) && date < localDate()) value.logs[date] = { date, status: 'completed', note: '' }
  const expected = dates.filter(date => date < localDate() && isScheduled(value, date)).length
  assert.equal(streakFor(value).current, expected)
})

test('custom frequency only schedules selected weekdays', () => {
  const value = habit({ frequency: 'custom', days: [1, 3, 5] })
  assert.equal(isScheduled(value, '2024-05-06'), true)
  assert.equal(isScheduled(value, '2024-05-07'), false)
  assert.equal(isScheduled(value, '2024-05-08'), true)
})
