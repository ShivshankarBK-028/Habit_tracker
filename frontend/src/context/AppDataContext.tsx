import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Habit, HabitStatus, Profile, ProfileData, Task, StoredState } from '../types/models'
import { dashboardApi, habitApi, profileApi, taskApi } from '../services/backend'

interface AppDataValue {
  state: StoredState; profile: Profile | null; data: ProfileData; loading: boolean; error: string | null
  retry: () => void; clearError: () => void; setTheme: (theme: 'dark' | 'light') => void
  createProfile: (name: string, sample?: boolean) => void; selectProfile: (id: string) => void
  updateProfileName: (name: string) => void; resetProfileData: (sample?: boolean) => void; deleteProfile: (id: string) => void
  saveHabit: (habit: Habit) => void; deleteHabit: (id: string) => void; logHabit: (habitId: string, date: string, status: HabitStatus | null, note?: string) => void; clearHabitLog: (habitId: string, date: string) => void
  saveTask: (task: Task) => void; deleteTask: (id: string) => void; toggleTask: (id: string) => void
}
const Context = createContext<AppDataValue | null>(null)
const PROFILE_KEY = 'disciplineos.selectedProfile'
const empty: ProfileData = { habits: [], tasks: [], lifestyle: [] }

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [profiles, setProfiles] = useState<(Profile & { theme?: 'dark' | 'light' })[]>([])
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() => localStorage.getItem(PROFILE_KEY))
  const [theme, setThemeState] = useState<'dark' | 'light'>('dark')
  const [data, setData] = useState<ProfileData>(empty)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshToken, setRefreshToken] = useState(0)
  const profile = profiles.find(item => item.id === activeProfileId) ?? null

  const loadProfiles = useCallback(async () => {
    try {
      const items = await profileApi.list()
      setProfiles(items)
      const preferred = localStorage.getItem(PROFILE_KEY)
      const selected = items.some(item => item.id === preferred) ? preferred : items[0]?.id ?? null
      setActiveProfileId(selected)
      if (selected) localStorage.setItem(PROFILE_KEY, selected)
      setError(null)
    } catch (e) { setError(message(e)); setProfiles([]) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void loadProfiles() }, [loadProfiles, refreshToken])

  const reloadData = useCallback(async (id: string) => {
    setData(empty)
    setLoading(true)
    try {
      const [habits, tasks] = await Promise.all([habitApi.list(id), taskApi.list(id)])
      await Promise.all([dashboardApi.get(id), dashboardApi.analytics(id)])
      setData({ habits, tasks, lifestyle: [] })
      setThemeState(profiles.find(item => item.id === id)?.theme ?? 'dark')
      setError(null)
    } catch (e) { setData(empty); setError(message(e)) }
    finally { setLoading(false) }
  }, [profiles])
  useEffect(() => { if (profile) void reloadData(profile.id); else if (profiles.length) { setData(empty); setLoading(false) } }, [profile?.id, profiles.length, reloadData])

  const run = useCallback(async (action: () => Promise<unknown>, id = profile?.id) => {
    if (!id) return
    setError(null)
    try { await action(); await reloadData(id) } catch (e) { setError(message(e)) }
  }, [profile?.id, reloadData])
  const value = useMemo<AppDataValue>(() => ({
    state: { version: 1, profiles, dataByProfile: {}, activeProfileId, theme }, profile: profile ?? null, data, loading, error,
    retry: () => setRefreshToken(n => n + 1), clearError: () => setError(null),
    setTheme: next => { setThemeState(next); if (profile) void profileApi.update(profile.id, { name: profile.name, theme: next }).then(updated => setProfiles(current => current.map(item => item.id === updated.id ? updated : item))).catch(e => setError(message(e))) },
    createProfile: name => { void (async () => { try { const created = await profileApi.create(name); setProfiles(current => [...current, created]); setActiveProfileId(created.id); localStorage.setItem(PROFILE_KEY, created.id); setError(null) } catch (e) { setError(message(e)) } })() },
    selectProfile: id => { if (profiles.some(item => item.id === id)) { localStorage.setItem(PROFILE_KEY, id); setData(empty); setActiveProfileId(id) } },
    updateProfileName: name => profile && void run(async () => { const updated = await profileApi.update(profile.id, { name, theme }); setProfiles(current => current.map(item => item.id === updated.id ? updated : item)) }),
    resetProfileData: () => { setError('Server-side bulk clearing is disabled. Delete individual records or profiles from the API.') },
    deleteProfile: id => { void (async () => { try { await profileApi.delete(id); const next = profiles.filter(item => item.id !== id); setProfiles(next); if (activeProfileId === id) { setData(empty); const nextId = next[0]?.id ?? null; setActiveProfileId(nextId); if (nextId) localStorage.setItem(PROFILE_KEY, nextId); else localStorage.removeItem(PROFILE_KEY) } setError(null) } catch (e) { setError(message(e)) } })() },
    saveHabit: habit => { if (profile) void run(() => habitApi.save(profile.id, habit)) },
    deleteHabit: id => { if (profile) void run(() => habitApi.delete(profile.id, id)) },
    logHabit: (habitId, date, status, note = '') => { if (!profile) return; const log = { date, status, note }; void run(() => habitApi.saveLog(profile.id, habitId, date, log)) },
    clearHabitLog: (habitId, date) => { if (!profile) return; void run(() => habitApi.deleteLog(profile.id, habitId, date)) },
    saveTask: task => { if (profile) void run(() => taskApi.save(profile.id, task)) },
    deleteTask: id => { if (profile) void run(() => taskApi.delete(profile.id, id)) },
    toggleTask: id => { if (!profile) return; const item = data.tasks.find(task => task.id === id); if (item) void run(() => taskApi.status(profile.id, id, !item.completed)) },
  }), [profiles, activeProfileId, theme, profile, data, loading, error, run, reloadData])
  return <Context.Provider value={value}>{children}</Context.Provider>
}

function message(error: unknown) { return error instanceof Error ? error.message : 'The request could not be completed.' }
export function useAppData(): AppDataValue { const context = useContext(Context); if (!context) throw new Error('useAppData must be used inside AppDataProvider'); return context }
