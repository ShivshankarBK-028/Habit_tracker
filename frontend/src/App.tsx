import { lazy, Suspense, useState } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { BarChart3, CalendarDays, CheckSquare, Command, LayoutDashboard, LogOut, Menu, MessageCircle, Moon, Settings, Sun, Target, Users, X } from 'lucide-react'
import { AppDataProvider, useAppData } from './context/AppDataContext'
import { ToastProvider } from './components/Toast'
import { Field } from './components/Modal'
import { authApi, getSessionToken } from './services/api'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const HabitsPage = lazy(() => import('./pages/HabitsPage'))
const TasksPage = lazy(() => import('./pages/TasksPage'))
const CalendarPage = lazy(() => import('./pages/CalendarPage'))
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const FriendsPage = lazy(() => import('./pages/FriendsPage'))
const GroupChatPage = lazy(() => import('./pages/GroupChatPage'))

const navigation = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Habits', to: '/habits', icon: Target },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare },
  { label: 'Calendar', to: '/calendar', icon: CalendarDays },
  { label: 'Analytics', to: '/analytics', icon: BarChart3 },
  { label: 'Friends', to: '/friends', icon: Users },
  { label: 'Group Chat', to: '/chat', icon: MessageCircle },
]

export default function App() {
  const [token, setToken] = useState(getSessionToken())
  if (!token) return <LoginPage onLogin={() => setToken(getSessionToken())} />
  return <AppDataProvider key={token}><ToastProvider><Application onLogout={() => { authApi.logout(); setToken(null) }} /></ToastProvider></AppDataProvider>
}

function Application({ onLogout }: { onLogout: () => void }) {
  const { state, profile, setTheme, loading, error, retry, clearError } = useAppData()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const current = navigation.find(item => item.to === location.pathname)?.label ?? 'Settings'
  const pendingTasks = usePendingCount()
  if (loading && state.profiles.length === 0) return <main className="profile-gate"><div className="loading-state"><span className="loading-spinner" />Connecting to DisciplineOS…</div></main>
  if (!profile) return <main className="profile-gate"><div className="profile-gate-card card"><h1>Profile unavailable</h1><p>{error ?? 'This account has no linked profile.'}</p><button className="button button-quiet" onClick={onLogout}>Log out</button></div></main>
  return <div className={`app-shell${state.theme === 'light' ? ' light-mode' : ''}`}>
    {menuOpen && <button aria-label="Close navigation" className="mobile-scrim" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar${menuOpen ? ' sidebar-open' : ''}`}>
      <div className="brand-row"><div className="brand-mark"><Command size={18} /></div><span>discipline<span className="brand-light">os</span></span><button className="icon-button close-menu" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={18} /></button></div>
      <div className="nav-label">YOUR SPACE</div><nav className="main-nav" aria-label="Main navigation">{navigation.map(({ label, to, icon: Icon }) => <NavLink key={to} end={to === '/'} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Tasks' && <span className="nav-count">{pendingTasks}</span>}</NavLink>)}</nav>
      <div className="sidebar-bottom"><NavLink to="/settings" onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Settings size={17} /><span>Settings</span></NavLink><div className="profile-row"><div className="profile-avatar">{profile.name.charAt(0).toUpperCase()}</div><div className="profile-copy"><b>{profile.name}</b><small>Private account</small></div><button className="icon-button" aria-label="Log out" title="Log out" onClick={onLogout}><LogOut size={15} /></button></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><div className="breadcrumb"><span>DisciplineOS</span><span className="crumb-slash">/</span><b>{current}</b></div><div className="top-actions"><span className="local-badge"><i /> Private account</span><button className="icon-button theme-toggle" aria-label={state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}>{state.theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button><div className="top-avatar">{profile.name.charAt(0).toUpperCase()}</div></div></header>
      <div className="page-content">{error && <div className="api-error" role="alert"><span>{error}</span><button className="text-button" onClick={() => { clearError(); retry() }}>Retry</button></div>}{loading && <div className="loading-state compact-loading"><span className="loading-spinner" />Refreshing your space…</div>}<Suspense fallback={<div className="loading-state"><span className="loading-spinner" />Opening your space…</div>}><Routes><Route path="/" element={<DashboardPage />} /><Route path="/habits" element={<HabitsPage />} /><Route path="/tasks" element={<TasksPage />} /><Route path="/calendar" element={<CalendarPage />} /><Route path="/analytics" element={<AnalyticsPage />} /><Route path="/friends" element={<FriendsPage />} /><Route path="/chat" element={<GroupChatPage />} /><Route path="/settings" element={<SettingsPage />} /><Route path="*" element={<DashboardPage />} /></Routes></Suspense><footer className="page-footer"><span>Private friend group</span><span>DisciplineOS · {profile.name}</span></footer></div>
    </main>
  </div>
}

function usePendingCount() { const { data } = useAppData(); return data.tasks.filter(task => !task.completed).length }

function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return <main className="profile-gate"><div className="profile-gate-brand"><div className="brand-mark"><Command size={20} /></div><b>discipline<span>os</span></b></div><form className="profile-gate-card card" onSubmit={async event => { event.preventDefault(); setError(''); setBusy(true); try { await authApi.login(username.trim(), password); onLogin() } catch (e) { setError(e instanceof Error ? e.message : 'Unable to log in.') } finally { setBusy(false) } }}><div className="eyebrow">A LITTLE MORE CONSISTENT, TOGETHER</div><h1>Welcome back</h1><p>Log in to your private friend group.</p>{error && <div className="api-error" role="alert">{error}</div>}<Field label="Username"><input autoFocus required autoComplete="username" maxLength={40} value={username} onChange={event => setUsername(event.target.value)} /></Field><Field label="Password"><input required type="password" autoComplete="current-password" maxLength={200} value={password} onChange={event => setPassword(event.target.value)} /></Field><button disabled={busy} className="button button-primary gate-create">{busy ? 'Signing in…' : 'Log in'}</button></form></main>
}