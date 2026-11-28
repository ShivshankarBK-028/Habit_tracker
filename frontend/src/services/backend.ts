import { request } from './api'
import { localDate } from './metrics'
import type { Habit, HabitLog, Profile, Task, Subtask, Priority } from '../types/models'

interface ProfileDto { id: string; name: string; theme: string; createdAt: string }
interface HabitDto { id: string; profileId: string; name: string; description: string; category: string; type: string; frequency: string; days: number[]; targetValue: number | null; targetUnit: string | null; active: boolean; startDate: string; createdAt: string }
interface LogDto { id: string; date: string; status: string; note: string; targetValue: number | null; actualValue: number | null }
interface TaskDto { id: string; title: string; description: string; category: string; priority: string; status: string; dueDate: string | null; estimateMinutes: number | null; subtasks: Subtask[]; createdAt: string; completedAt: string | null }

const profilePath = (id: string) => `/profiles/${encodeURIComponent(id)}`
const apiCategory = (v: string) => v.toUpperCase()
const uiCategory = (v: string) => v.charAt(0).toUpperCase() + v.slice(1).toLowerCase()
const idProfile = (p: ProfileDto): Profile & { theme: 'dark' | 'light' } => ({ id: p.id, name: p.name, createdAt: p.createdAt, theme: p.theme === 'light' ? 'light' : 'dark' })
const toHabit = (h: HabitDto, logs: LogDto[]): Habit => ({
  id: h.id, name: h.name, description: h.description ?? '', category: uiCategory(h.category), type: h.type.toLowerCase() as Habit['type'],
  frequency: h.frequency.toLowerCase() as Habit['frequency'], days: h.days ?? [], target: [h.targetValue, h.targetUnit].filter(Boolean).join(' '),
  startDate: h.startDate, active: h.active, logs: Object.fromEntries(logs.map(log => [log.date, { date: log.date, status: log.status ? log.status.toLowerCase() as HabitLog['status'] : null, note: log.note ?? '' }])),
})
const targetParts = (value: string) => { const match = value.trim().match(/^([\d.]+)\s*(.*)$/); return match ? { targetValue: Number(match[1]), targetUnit: match[2] || null } : { targetValue: null, targetUnit: value.trim() || null } }
const toHabitInput = (h: Habit) => ({ name: h.name, description: h.description, category: apiCategory(h.category), type: h.type.toUpperCase(), frequency: h.frequency.toUpperCase(), days: h.days, ...targetParts(h.target), active: h.active !== false, startDate: h.startDate })
const toTask = (t: TaskDto): Task => ({ id: t.id, title: t.title, description: t.description ?? '', category: uiCategory(t.category), priority: uiCategory(t.priority) as Priority, dueDate: t.dueDate ?? '', estimateMinutes: t.estimateMinutes, completed: t.status === 'COMPLETED', completedAt: t.completedAt ? localDate(new Date(t.completedAt)) : null, createdAt: t.createdAt, subtasks: t.subtasks ?? [] })
const toTaskInput = (t: Task) => ({ title: t.title, description: t.description, category: apiCategory(t.category), priority: t.priority.toUpperCase(), status: t.completed ? 'COMPLETED' : 'PENDING', dueDate: t.dueDate || null, estimateMinutes: t.estimateMinutes, subtasks: t.subtasks })

export const profileApi = {
  list: async () => (await request<ProfileDto[]>('/profiles')).map(idProfile),
  create: async (name: string) => idProfile(await request<ProfileDto>('/profiles', { method: 'POST', body: JSON.stringify({ name, theme: 'dark' }) })),
  update: async (id: string, input: { name: string; theme: 'dark' | 'light' }) => idProfile(await request<ProfileDto>(profilePath(id), { method: 'PUT', body: JSON.stringify(input) })),
  delete: (id: string) => request<void>(profilePath(id), { method: 'DELETE' }),
}

export const habitApi = {
  list: async (profileId: string) => {
    const habits = await request<HabitDto[]>(`${profilePath(profileId)}/habits`)
    return Promise.all(habits.map(async habit => toHabit(habit, await request<LogDto[]>(`${profilePath(profileId)}/habits/${habit.id}/logs`))))
  },
  save: async (profileId: string, habit: Habit) => {
    const method = habit.id.length === 24 ? 'PUT' : 'POST'
    const path = `${profilePath(profileId)}/habits${method === 'PUT' ? `/${habit.id}` : ''}`
    return request<HabitDto>(path, { method, body: JSON.stringify(toHabitInput(habit)) })
  },
  delete: (profileId: string, habitId: string) => request<void>(`${profilePath(profileId)}/habits/${habitId}`, { method: 'DELETE' }),
  saveLog: (profileId: string, habitId: string, date: string, log: HabitLog) => request<LogDto>(`${profilePath(profileId)}/habits/${habitId}/logs/${date}`, { method: 'PUT', body: JSON.stringify({ date, status: log.status?.toUpperCase() ?? null, note: log.note }) }),
  deleteLog: (profileId: string, habitId: string, date: string) => request<void>(`${profilePath(profileId)}/habits/${habitId}/logs/${date}`, { method: 'DELETE' }),
}

export const taskApi = {
  list: async (profileId: string) => (await request<TaskDto[]>(`${profilePath(profileId)}/tasks`)).map(toTask),
  save: async (profileId: string, task: Task) => {
    const method = task.id.length === 24 ? 'PUT' : 'POST'
    const path = `${profilePath(profileId)}/tasks${method === 'PUT' ? `/${task.id}` : ''}`
    return request<TaskDto>(path, { method, body: JSON.stringify(toTaskInput(task)) })
  },
  delete: (profileId: string, taskId: string) => request<void>(`${profilePath(profileId)}/tasks/${taskId}`, { method: 'DELETE' }),
  status: (profileId: string, taskId: string, completed: boolean) => request<TaskDto>(`${profilePath(profileId)}/tasks/${taskId}/status`, { method: 'PATCH', body: JSON.stringify({ status: completed ? 'COMPLETED' : 'PENDING' }) }),
}

export const dashboardApi = {
  get: (profileId: string) => request<Record<string, unknown>>(`${profilePath(profileId)}/dashboard`),
  calendar: (profileId: string, from: string, to: string) => request<Record<string, unknown>>(`${profilePath(profileId)}/calendar?from=${from}&to=${to}`),
  analytics: (profileId: string, days = 30) => request<Record<string, unknown>>(`${profilePath(profileId)}/analytics?days=${days}`),
}

export interface FriendSummary { userId: string; username: string; currentStreak: number; longestStreak: number; todayCompletionPercent: number; weeklyConsistencyPercent: number; completedTasksThisWeek: number }
export interface GroupSummary { memberCount: number; averageWeeklyConsistencyPercent: number; completedTasksThisWeek: number }
export const friendsApi = {
  list: () => request<FriendSummary[]>('/friends'),
  get: (userId: string) => request<FriendSummary>(`/friends/${encodeURIComponent(userId)}`),
  group: () => request<GroupSummary>('/friends/group-summary'),
}
export interface ChatMessage { id: string; username: string; message: string; timestamp: string }
export const chatApi = {
  history: () => request<ChatMessage[]>('/chat/messages?limit=100'),
  send: (message: string) => request<ChatMessage>('/chat/messages', { method: 'POST', body: JSON.stringify({ message }) }),
}
export interface AdminProfile { id: string; name: string; theme: string }
export const adminApi = {
  profiles: () => request<AdminProfile[]>('/admin/profiles'),
  createUser: (input: { username: string; password: string; profileId: string; timezone: string }) => request('/admin/users', { method: 'POST', body: JSON.stringify(input) }),
}
