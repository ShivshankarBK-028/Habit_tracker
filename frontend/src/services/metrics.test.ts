import assert from 'node:assert/strict'
import test from 'node:test'
import type { Habit } from '../types/models.ts'
import { dailyHabitStats, dateFromToday, dateRange, habitCompletion, isScheduled, localDate, overallHabitRate, statusFor, streakFor, weeklyHabitPercent } from './metrics.ts'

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

test('seven consecutive completions calculate current, longest, and total streak deterministically', () => {
  const value = habit({ startDate: '2024-01-01' })
  for (const date of dateRange('2024-01-01', '2024-01-07')) value.logs[date] = { date, status: 'completed', note: '' }
  assert.deepEqual(streakFor(value, '2024-01-07'), { current: 7, longest: 7, total: 7 })
})

test('missed, skipped, and partial scheduled days break streaks and never count as complete', () => {
  for (const status of ['missed', 'skipped', 'partial'] as const) {
    const value = habit({ startDate: '2024-02-01' })
    value.logs['2024-02-01'] = { date: '2024-02-01', status: 'completed', note: '' }
    value.logs['2024-02-02'] = { date: '2024-02-02', status, note: '' }
    value.logs['2024-02-03'] = { date: '2024-02-03', status: 'completed', note: '' }
    assert.deepEqual(streakFor(value, '2024-02-03'), { current: 1, longest: 1, total: 2 })
  }
})

test('weekday and weekend schedules ignore unscheduled days in their streaks', () => {
  const weekday = habit({ frequency: 'weekdays', startDate: '2024-05-06' })
  for (const date of ['2024-05-06', '2024-05-07', '2024-05-08', '2024-05-09', '2024-05-10']) weekday.logs[date] = { date, status: 'completed', note: '' }
  assert.deepEqual(streakFor(weekday, '2024-05-12'), { current: 5, longest: 5, total: 5 })
  const weekend = habit({ frequency: 'weekends', startDate: '2024-05-04' })
  for (const date of ['2024-05-04', '2024-05-05', '2024-05-11', '2024-05-12']) weekend.logs[date] = { date, status: 'completed', note: '' }
  assert.deepEqual(streakFor(weekend, '2024-05-12'), { current: 4, longest: 4, total: 4 })
})

test('habit started midweek excludes dates before its start and future dates from completion rates', () => {
  const value = habit({ frequency: 'weekdays', startDate: '2024-05-08' })
  value.logs['2024-05-08'] = { date: '2024-05-08', status: 'completed', note: '' }
  value.logs['2024-05-09'] = { date: '2024-05-09', status: 'completed', note: '' }
  value.logs['2024-05-10'] = { date: '2024-05-10', status: 'completed', note: '' }
  value.logs['2024-05-06'] = { date: '2024-05-06', status: 'completed', note: '' }
  const result = habitCompletion(value, '2024-05-06', '2024-05-13', '2024-05-10')
  assert.deepEqual(result, { complete: 3, scheduled: 3, percent: 100 })
})

test('deactivated habits have no scheduled opportunities; reactivation resumes schedule with gaps breaking the streak', () => {
  const value = habit({ startDate: '2024-01-01', active: false })
  value.logs['2024-01-01'] = { date: '2024-01-01', status: 'completed', note: '' }
  assert.deepEqual(streakFor(value, '2024-01-01'), { current: 0, longest: 1, total: 1 })
  value.active = true
  assert.deepEqual(streakFor(value, '2024-01-03'), { current: 0, longest: 1, total: 1 })
})

test('no logs produce zero progress, and repeated same-date updates use the latest stored status', () => {
  const value = habit({ startDate: '2024-03-01' })
  assert.deepEqual(streakFor(value, '2024-03-02'), { current: 0, longest: 0, total: 0 })
  value.logs['2024-03-01'] = { date: '2024-03-01', status: 'skipped', note: '' }
  value.logs['2024-03-01'] = { date: '2024-03-01', status: 'completed', note: 'updated' }
  assert.deepEqual(streakFor(value, '2024-03-01'), { current: 1, longest: 1, total: 1 })
  value.logs['2024-03-01'] = { date: '2024-03-01', status: 'partial', note: 'updated again' }
  assert.deepEqual(streakFor(value, '2024-03-01'), { current: 0, longest: 0, total: 0 })
})

test('month and year boundaries are continuous calendar days', () => {
  const value = habit({ startDate: '2023-12-30' })
  for (const date of ['2023-12-30', '2023-12-31', '2024-01-01', '2024-01-02']) value.logs[date] = { date, status: 'completed', note: '' }
  assert.deepEqual(streakFor(value, '2024-01-02'), { current: 4, longest: 4, total: 4 })
})

test('weekly and monthly progress rates count scheduled opportunities only and treat partial as incomplete', () => {
  const weekdays = habit({ frequency: 'weekdays', startDate: '2024-05-06' })
  for (const date of ['2024-05-06', '2024-05-07', '2024-05-08']) weekdays.logs[date] = { date, status: 'completed', note: '' }
  weekdays.logs['2024-05-09'] = { date: '2024-05-09', status: 'partial', note: '' }
  weekdays.logs['2024-05-10'] = { date: '2024-05-10', status: 'skipped', note: '' }
  assert.equal(weeklyHabitPercent([weekdays], '2024-05-12'), 60)
  assert.equal(overallHabitRate([weekdays], '2024-05-06', '2024-05-12'), 60)
  assert.equal(dailyHabitStats([weekdays], '2024-05-09').percent, 0)
  assert.equal(statusFor(weekdays, '2024-05-09'), 'partial')
  assert.equal(statusFor(weekdays, '2024-05-11'), 'not-scheduled')

  const month = habit({ startDate: '2024-04-01' })
  for (const date of dateRange('2024-04-01', '2024-04-30').slice(0, 15)) month.logs[date] = { date, status: 'completed', note: '' }
  assert.equal(habitCompletion(month, '2024-04-01', '2024-04-30', '2024-04-30').percent, 50)
})
