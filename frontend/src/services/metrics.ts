import type { Habit, HabitStatus, ProfileData, Task } from '../types/models'

export const localDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function dateFromToday(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return localDate(date)
}

export function dateRange(start: string, end: string): string[] {
  const dates: string[] = []
  const cursor = new Date(`${start}T12:00:00`)
  const last = new Date(`${end}T12:00:00`)
  while (cursor <= last) {
    dates.push(localDate(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return dates
}

export function isScheduled(habit: Habit, date: string): boolean {
  if (habit.active === false) return false
  if (date < habit.startDate) return false
  const weekday = new Date(`${date}T12:00:00`).getDay()
  if (habit.frequency === 'daily') return true
  if (habit.frequency === 'weekdays') return weekday >= 1 && weekday <= 5
  if (habit.frequency === 'weekends') return weekday === 0 || weekday === 6
  return habit.days.includes(weekday)
}

export function statusFor(habit: Habit, date: string): HabitStatus | 'pending' | 'not-scheduled' {
  if (!isScheduled(habit, date)) return 'not-scheduled'
  return habit.logs[date]?.status ?? 'pending'
}

export function habitCompletion(habit: Habit, start: string, end: string, asOf = localDate()): { complete: number; scheduled: number; percent: number } {
  const days = dateRange(start, end).filter(date => isScheduled(habit, date) && date <= asOf)
  const complete = days.filter(date => habit.logs[date]?.status === 'completed').length
  return { complete, scheduled: days.length, percent: days.length ? Math.round((complete / days.length) * 100) : 0 }
}

export function streakFor(habit: Habit, today = localDate()): { current: number; longest: number; total: number } {
  if (habit.active === false) {
    const history = streakFor({ ...habit, active: true }, today)
    return { ...history, current: 0 }
  }
  const start = habit.startDate
  if (start > today) return { current: 0, longest: 0, total: 0 }
  const dates = dateRange(start, today)
  let longest = 0
  let run = 0
  let total = 0
  for (const date of dates) {
    if (!isScheduled(habit, date)) continue
    if (habit.logs[date]?.status === 'completed') {
      run += 1
      total += 1
      longest = Math.max(longest, run)
    } else {
      run = 0
    }
  }
  let current = 0
  for (const date of [...dates].reverse()) {
    if (!isScheduled(habit, date)) continue
    if (date === today && habit.logs[date]?.status == null) continue
    if (habit.logs[date]?.status !== 'completed') break
    current += 1
  }
  return { current, longest, total }
}

export function dailyHabitStats(habits: Habit[], date = localDate()) {
  const scheduled = habits.filter(habit => isScheduled(habit, date))
  const completed = scheduled.filter(habit => habit.logs[date]?.status === 'completed').length
  return { scheduled, completed, percent: scheduled.length ? Math.round((completed / scheduled.length) * 100) : 0 }
}

export function taskCounts(tasks: Task[], date = localDate()) {
  const dueToday = tasks.filter(task => task.dueDate === date)
  const completedToday = tasks.filter(task => task.completed && task.completedAt === date)
  return { dueToday, completedToday, pending: tasks.filter(task => !task.completed), completed: tasks.filter(task => task.completed), overdue: tasks.filter(task => !task.completed && task.dueDate && task.dueDate < date) }
}

export function weeklyHabitPercent(habits: Habit[], end = localDate()): number {
  const start = dateFrom(end, -6)
  let scheduled = 0
  let complete = 0
  for (const habit of habits) {
    const stats = habitCompletion(habit, start, end, end)
    scheduled += stats.scheduled
    complete += stats.complete
  }
  return scheduled ? Math.round((complete / scheduled) * 100) : 0
}

export function dateFrom(date: string, offset: number): string {
  const value = new Date(`${date}T12:00:00`)
  value.setDate(value.getDate() + offset)
  return localDate(value)
}

export function weeklyTrend(data: ProfileData) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = dateFromToday(index - 6)
    const stats = dailyHabitStats(data.habits, date)
    const tasksDone = data.tasks.filter(task => task.completed && task.completedAt === date).length
    return { day: new Intl.DateTimeFormat('en', { weekday: 'short' }).format(new Date(`${date}T12:00:00`)), habits: stats.percent, tasks: tasksDone, date }
  })
}

export function overallHabitRate(habits: Habit[], start: string, end: string): number {
  let scheduled = 0
  let completed = 0
  for (const habit of habits) {
    const stats = habitCompletion(habit, start, end, end)
    scheduled += stats.scheduled
    completed += stats.complete
  }
  return scheduled ? Math.round((completed / scheduled) * 100) : 0
}

export function activityForDate(habits: Habit[], tasks: Task[], date: string) {
  const scheduled = habits.filter(habit => isScheduled(habit, date))
  const doneHabits = scheduled.filter(habit => habit.logs[date]?.status === 'completed')
  const tasksDue = tasks.filter(task => task.dueDate === date)
  return { scheduled, doneHabits, tasks: tasksDue }
}

export function recentEvents(data: ProfileData) {
  const habitEvents = data.habits.flatMap(habit => Object.values(habit.logs).filter(log => log.status || log.note).map(log => ({ id: `${habit.id}-${log.date}`, date: log.date, title: habit.name, detail: log.status ? `Habit ${log.status}` : 'Habit note added', kind: 'habit' as const })))
  const taskEvents = data.tasks.filter(task => task.completed).map(task => ({ id: `${task.id}-done`, date: task.completedAt || task.dueDate || task.createdAt.slice(0, 10), title: task.title, detail: 'Task completed', kind: 'task' as const }))
  return [...habitEvents, ...taskEvents].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
}

export const monthStart = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-01`
export const monthEnd = (date = new Date()) => localDate(new Date(date.getFullYear(), date.getMonth() + 1, 0))
