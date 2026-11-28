import { useEffect, useState } from 'react'
import { Check, Download, Moon, Sun, UserRound, Users } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../components/Toast'
import { adminApi, type AdminProfile } from '../services/backend'
import { authApi, type AuthUser } from '../services/api'

export default function SettingsPage() {
  const { state, profile, setTheme, updateProfileName } = useAppData()
  const { notify } = useToast()
  const [name, setName] = useState(profile?.name ?? '')
  useEffect(() => setName(profile?.name ?? ''), [profile?.id, profile?.name])
  if (!profile) return null
  const exportLegacy = () => {
    const old = localStorage.getItem('disciplineos.local.v1')
    if (!old) { notify('No previous browser data was found', 'info'); return }
    const file = new Blob([old], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = 'disciplineos-local-backup.json'; link.click(); URL.revokeObjectURL(link.href); notify('Previous local data exported', 'info')
  }
  return <>
    <div className="page-title-row"><div><div className="eyebrow">MAKE THIS SPACE YOURS</div><h1>Settings</h1><p className="muted">Your account and appearance.</p></div></div>
    <div className="settings-layout">
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><UserRound size={17} /></span><div><h2>Profile</h2><p>Change your display name.</p></div></div><form className="settings-form" onSubmit={event => { event.preventDefault(); if (name.trim()) { updateProfileName(name); notify('Profile name updated') } }}><label className="field"><span>Display name</span><input required maxLength={40} value={name} onChange={event => setName(event.target.value)} /></label><button className="button button-quiet" type="submit"><Check size={14} /> Save name</button></form></section>
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><Sun size={17} /></span><div><h2>Appearance</h2><p>Choose the theme that feels comfortable.</p></div></div><div className="theme-choices"><button className={state.theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')}><span className="theme-preview dark-preview"><Moon size={18} /></span><b>Dark</b>{state.theme === 'dark' && <Check size={15} />}</button><button className={state.theme === 'light' ? 'selected' : ''} onClick={() => setTheme('light')}><span className="theme-preview light-preview"><Sun size={18} /></span><b>Light</b>{state.theme === 'light' && <Check size={15} />}</button></div></section>
      <AdminAccounts />
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><Download size={17} /></span><div><h2>Previous browser data</h2><p>Export the old local browser file before migrating records.</p></div></div><div className="data-actions"><div><b>Download local backup</b><span>Export existing local profile data as JSON.</span></div><button className="button button-quiet" onClick={exportLegacy}><Download size={14} /> Export JSON</button></div></section>
    </div>
  </>
}

function AdminAccounts() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [profiles, setProfiles] = useState<AdminProfile[]>([])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [profileId, setProfileId] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { void authApi.me().then(account => { setUser(account); if (account.admin) void adminApi.profiles().then(items => { setProfiles(items); setProfileId(items[0]?.id ?? '') }).catch(e => setError(e.message)) }).catch(() => undefined) }, [])
  if (!user?.admin) return null
  return <section className="card settings-card admin-accounts"><div className="settings-section-heading"><span className="settings-icon"><Users size={17} /></span><div><h2>Friend accounts</h2><p>Link a login to existing data or create a fresh profile for a friend.</p></div></div>{error && <div className="api-error" role="alert">{error}</div>}{notice && <p className="muted" role="status">{notice}</p>}<form className="admin-account-form" onSubmit={async event => { event.preventDefault(); setError(''); setNotice(''); try { await adminApi.createUser({ username: username.trim(), password, profileId, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }); setNotice(`Account created for ${username.trim()}.`); setUsername(''); setPassword(''); setProfiles(items => items.filter(item => item.id !== profileId)); setProfileId('') } catch (e) { setError(e instanceof Error ? e.message : 'Could not create account.') } }}><label className="field"><span>Username</span><input required maxLength={40} autoComplete="off" value={username} onChange={event => setUsername(event.target.value)} /></label><label className="field"><span>Temporary password (12+ characters)</span><input required minLength={12} maxLength={200} autoComplete="new-password" type="password" value={password} onChange={event => setPassword(event.target.value)} /></label><label className="field"><span>Profile to link</span><select value={profileId} onChange={event => setProfileId(event.target.value)}><option value="">Create a new profile</option>{profiles.map(item => <option key={item.id} value={item.id}>{item.name} (keep existing records)</option>)}</select></label><button className="button button-primary">Create account</button></form></section>
}
