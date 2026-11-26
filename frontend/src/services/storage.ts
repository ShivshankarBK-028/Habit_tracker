import type { Habit, LifestyleEntry, Profile, ProfileData, StoredState, Task } from '../types/models'

const STORAGE_KEY = 'disciplineos.local.v1'
const today = () => localDate(new Date())
const dateOffset = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return localDate(date)
}
const localDate = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const ids = () => crypto.randomUUID()

export function createId(): string {
  return ids()
}

export function createEmptyProfileData(): ProfileData {
  return { habits: [], tasks: [], lifestyle: [] }
}

function sampleData(): ProfileData {
  const habits: Habit[] = [
    { id: 'sample-habit-water', name: 'Drink more water', description: 'Keep a glass nearby through the day.', category: 'Health', type: 'positive', frequency: 'daily', days: [], target: '8 glasses', startDate: dateOffset(-20), logs: {} },
    { id: 'sample-habit-read', name: 'Read for 20 minutes', description: 'A few pages every day add up.', category: 'Education', type: 'positive', frequency: 'daily', days: [], target: '20 min', startDate: dateOffset(-20), logs: {} },
    { id: 'sample-habit-walk', name: 'Go for a walk', description: 'Get outside and move a little.', category: 'Fitness', type: 'positive', frequency: 'weekdays', days: [], target: '30 min', startDate: dateOffset(-20), logs: {} },
  ]
  for (const habit of habits) {
    for (let offset = 1; offset <= 14; offset += 1) {
      const date = dateOffset(-offset)
      const day = new Date(`${date}T12:00:00`).getDay()
      if (habit.frequency === 'weekdays' && (day === 0 || day === 6)) continue
      if ((offset + habit.id.length) % 4 !== 0) habit.logs[date] = { date, status: 'completed', note: '' }
    }
  }
  const tasks: Task[] = [
    { id: 'sample-task-plan', title: 'Plan the week', description: 'Choose a few priorities to focus on.', priority: 'Medium', category: 'Personal', dueDate: today(), estimateMinutes: 15, completed: false, completedAt: null, createdAt: new Date().toISOString(), subtasks: [] },
    { id: 'sample-task-course', title: 'Finish course lesson', description: 'Continue the course where I left off.', priority: 'High', category: 'Education', dueDate: dateOffset(1), estimateMinutes: 45, completed: false, completedAt: null, createdAt: new Date().toISOString(), subtasks: [{ id: ids(), title: 'Review notes', completed: true }, { id: ids(), title: 'Complete practice quiz', completed: false }] },
    { id: 'sample-task-email', title: 'Reply to messages', description: '', priority: 'Low', category: 'Personal', dueDate: dateOffset(-1), estimateMinutes: 10, completed: true, completedAt: today(), createdAt: new Date().toISOString(), subtasks: [] },
  ]
  return { habits, tasks, lifestyle: [] }
}

export function createSampleState(): StoredState {
  const profile: Profile = { id: 'sample-profile', name: 'Alex Morgan', createdAt: new Date().toISOString() }
  return { version: 1, profiles: [profile], dataByProfile: { [profile.id]: sampleData() }, activeProfileId: null, theme: 'dark' }
}

export function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createSampleState()
    const parsed: unknown = JSON.parse(raw)
    if (!isStoredState(parsed)) return createSampleState()
    return parsed
  } catch {
    return createSampleState()
  }
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (error) {
    console.error('DisciplineOS could not save browser data.', error)
  }
}

export function hasSavedState(): boolean {
  try { return localStorage.getItem(STORAGE_KEY) !== null } catch { return false }
}

export function createProfileData(): ProfileData {
  return createEmptyProfileData()
}

function isStoredState(value: unknown): value is StoredState {
  if (!value || typeof value !== 'object') return false
  const state = value as Partial<StoredState>
  if (state.version !== 1 || !Array.isArray(state.profiles) || !state.dataByProfile || typeof state.dataByProfile !== 'object') return false
  if (!state.profiles.every(profile => profile && typeof profile.id === 'string' && typeof profile.name === 'string')) return false
  if (state.activeProfileId !== null && typeof state.activeProfileId !== 'string') return false
  if (state.theme !== 'dark' && state.theme !== 'light') return false
  return Object.values(state.dataByProfile).every(data => data && Array.isArray(data.habits) && Array.isArray(data.tasks) && Array.isArray(data.lifestyle))
}

export function normalizeLifestyleEntry(entry: LifestyleEntry): LifestyleEntry {
  if (!entry.bedTime || !entry.wakeTime) return entry
  const [bedHours, bedMinutes] = entry.bedTime.split(':').map(Number)
  const [wakeHours, wakeMinutes] = entry.wakeTime.split(':').map(Number)
  const bed = bedHours * 60 + bedMinutes
  let wake = wakeHours * 60 + wakeMinutes
  if (wake < bed) wake += 1440
  return { ...entry, sleepHours: Math.round(((wake - bed) / 60) * 10) / 10 }
}

export function emptyTask(): Task {
  return { id: createId(), title: '', description: '', priority: 'Medium', category: 'Personal', dueDate: '', estimateMinutes: null, completed: false, completedAt: null, createdAt: new Date().toISOString(), subtasks: [] }
}

export function emptyHabit(): Habit {
  return { id: createId(), name: '', description: '', category: 'Health', type: 'positive', frequency: 'daily', days: [], target: '', startDate: today(), logs: {} }
}
