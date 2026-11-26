export type HabitStatus = 'completed' | 'skipped' | 'missed' | 'partial'
export type HabitFrequency = 'daily' | 'weekdays' | 'weekends' | 'custom'
export type Priority = 'Low' | 'Medium' | 'High'

export interface HabitLog {
  date: string
  status: HabitStatus | null
  note: string
}

export interface Habit {
  id: string
  name: string
  description: string
  category: string
  type: 'positive' | 'negative'
  frequency: HabitFrequency
  days: number[]
  target: string
  startDate: string
  logs: Record<string, HabitLog>
  active?: boolean
}

export interface Subtask {
  id: string
  title: string
  completed: boolean
}

export interface Task {
  id: string
  title: string
  description: string
  priority: Priority
  category: string
  dueDate: string
  estimateMinutes: number | null
  completed: boolean
  completedAt: string | null
  createdAt: string
  subtasks: Subtask[]
}

export interface LifestyleEntry {
  id: string
  date: string
  bedTime: string
  wakeTime: string
  sleepHours: number | null
  workout: string
  workoutMinutes: number | null
  steps: number | null
  weight: number | null
  waterLitres: number | null
  mood: number | null
  energy: number | null
  note: string
}

export interface ProfileData {
  habits: Habit[]
  tasks: Task[]
  lifestyle: LifestyleEntry[]
}

export interface Profile {
  id: string
  name: string
  createdAt: string
}

export interface StoredState {
  version: 1
  profiles: Profile[]
  dataByProfile: Record<string, ProfileData>
  activeProfileId: string | null
  theme: 'dark' | 'light'
}
