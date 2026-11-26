import { lazy, Suspense, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { BarChart3, CalendarDays, CheckSquare, ChevronDown, Command, LayoutDashboard, Menu, Moon, Plus, Settings, Sun, Target, Users, X } from 'lucide-react'
import { AppDataProvider, useAppData } from './context/AppDataContext'
import { ToastProvider } from './components/Toast'
import { Field, Modal } from './components/Modal'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const HabitsPage = lazy(() => import('./pages/HabitsPage'))
const TasksPage = lazy(() => import('./pages/TasksPage'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Habits', to: '/habits', icon: Target },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare },
  { label: 'Calendar', to: '/calendar', icon: CalendarDays },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
]

export default function App() {
  return <AppDataProvider><ToastProvider><Application /></ToastProvider></AppDataProvider>
}

function Application() {
  const { state, profile, setTheme, createProfile, selectProfile, loading, error, retry, clearError } = useAppData()
  const [menuOpen, setMenuOpen] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const location = useLocation()
  const current = navigation.find(item => item.to === location.pathname)?.label ?? 'Settings'
  const pendingTasks = usePendingCount()

  if (loading && state.profiles.length === 0) return <main className="profile-gate"><div className="loading-state"><span className="loading-spinner" />Connecting to DisciplineOS…</div></main>
  if (!profile) return <ProfilePicker theme={state.theme} error={error} retry={retry} onCreate={name => createProfile(name, false)} onSelect={selectProfile} profiles={state.profiles} />

  return <div className={`app-shell${state.theme === 'light' ? ' light-mode' : ''}`}>
    {menuOpen && <button aria-label="Close navigation" className="mobile-scrim" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
      <div className="brand-row"><div className="brand-mark"><Command size={18} /></div><span>discipline<span className="brand-light">os</span></span><button className="icon-button close-menu" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={18} /></button></div>
      <div className="nav-label">YOUR SPACE</div>
      <nav className="main-nav" aria-label="Main navigation">{navigation.map(({ label, to, icon: Icon }) => <NavLink key={to} end={to === '/'} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Tasks' && <span className="nav-count">{pendingTasks}</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><NavLink to="/settings" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Settings size={17} /><span>Settings</span></NavLink><div className="nav-link profile-switch"><Users size={17} /><select aria-label="Switch profile" value={profile.id} onChange={event => { selectProfile(event.target.value); setMenuOpen(false) }}>{state.profiles.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select><ChevronDown size={14} /></div><button className="new-profile-link" onClick={() => setShowCreate(true)}><Plus size={13} /> Add friend profile</button><div className="profile-row"><div className="profile-avatar">{profile.name.charAt(0).toUpperCase()}</div><div className="profile-copy"><b>{profile.name}</b><small>Server profile</small></div><span className="local-only-indicator" title="Not an authenticated account" /> </div></div>
    </aside>

    <main className="main-area"><header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>DisciplineOS</span><span className="crumb-slash">/</span><b>{current}</b></div><div className="top-actions"><span className="local-badge"><i /> Friend profile</span><button className="icon-button theme-toggle" aria-label={state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}>{state.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button><div className="top-avatar">{profile.name.charAt(0).toUpperCase()}</div></div></header>
      <div className="page-content">{error && <div className="api-error" role="alert"><span>{error}</span><button className="text-button" onClick={() => { clearError(); retry() }}>Retry</button></div>}{loading && <div className="loading-state compact-loading"><span className="loading-spinner" />Refreshing this profile…</div>}<Suspense fallback={<div className="loading-state"><span className="loading-spinner" />Opening your space…</div>}><Routes><Route path="/" element={<DashboardPage />} /><Route path="/habits" element={<HabitsPage />} /><Route path="/tasks" element={<TasksPage />} /><Route path="/calendar" element={<CalendarPage />} /><Route path="/analytics" element={<AnalyticsPage />} /><Route path="/settings" element={<SettingsPage />} /><Route path="*" element={<DashboardPage />} /></Routes></Suspense><footer className="page-footer"><span>MongoDB-backed friend profile</span><span>DisciplineOS <i>·</i> {profile.name}</span></footer></div>
    </main>
    {showCreate && <CreateProfileModal onClose={() => setShowCreate(false)} onCreate={name => { createProfile(name, false); setShowCreate(false) }} />}
  </div>
}

function usePendingCount() {
  const { data } = useAppData()
  return data.tasks.filter(task => !task.completed).length
}

function ProfilePicker({ profiles, onCreate, onSelect, theme, error, retry }: { profiles: { id: string; name: string }[]; onCreate: (name: string) => void; onSelect: (id: string) => void; theme: 'dark' | 'light'; error: string | null; retry: () => void }) {
  const [showCreate, setShowCreate] = useState(false)
  return <main className={`profile-gate${theme === 'light' ? ' gate-light' : ''}`}><div className="profile-gate-brand"><div className="brand-mark"><Command size={20} /></div><b>discipline<span>os</span></b></div><div className="profile-gate-card card"><div className="eyebrow">A LITTLE MORE CONSISTENT, TOGETHER</div><h1>Who's checking in?</h1><p>Choose a friend profile. Each profile's habits, logs, and tasks are stored separately on the server.</p>{error && <div className="api-error" role="alert"><span>{error}</span><button className="text-button" onClick={retry}>Retry</button></div>}<div className="profile-choice-list">{profiles.map(profile => <button className="profile-choice" key={profile.id} onClick={() => onSelect(profile.id)}><span>{profile.name.charAt(0).toUpperCase()}</span><div><b>{profile.name}</b><small>Continue to your space</small></div><ChevronDown size={15} /></button>)}</div><button className="button button-primary gate-create" onClick={() => setShowCreate(true)}><Plus size={15} /> Create a profile</button><div className="local-notice"><Users size={15} /> Profiles only select a workspace; they are not secure accounts. Avoid sensitive data.</div></div>{showCreate && <CreateProfileModal onClose={() => setShowCreate(false)} onCreate={name => onCreate(name)} />}</main>
}

function CreateProfileModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState('')
  return <Modal title="Create a local profile" onClose={onClose}><form className="form-grid" onSubmit={event => { event.preventDefault(); if (name.trim()) onCreate(name.trim()) }}><p className="muted">Each profile has its own habits, tasks, and personal records on this browser.</p><Field label="Name"><input autoFocus required maxLength={40} value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Sam" /></Field><div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">Create profile</button></div></form></Modal>
}
