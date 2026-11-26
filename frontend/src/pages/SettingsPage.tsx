import { useEffect, useState } from 'react'
import { Check, Download, Moon, Sun, Trash2, UserRound, Users } from 'lucide-react'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../components/Toast'

export default function SettingsPage() {
  const { state, profile, setTheme, updateProfileName, deleteProfile } = useAppData()
  const { notify } = useToast()
  const [name, setName] = useState(profile?.name ?? '')
  useEffect(() => setName(profile?.name ?? ''), [profile?.id, profile?.name])
  if (!profile) return null

  const saveName = (event: React.FormEvent) => { event.preventDefault(); if (name.trim()) { updateProfileName(name); notify('Profile name updated') } }
  const exportLegacy = () => {
    const old = localStorage.getItem('disciplineos.local.v1')
    if (!old) { notify('No previous browser data was found', 'info'); return }
    const file = new Blob([old], { type: 'application/json' })
    const link = document.createElement('a'); link.href = URL.createObjectURL(file); link.download = 'disciplineos-local-backup.json'; link.click(); URL.revokeObjectURL(link.href)
    notify('Previous local data exported', 'info')
  }
  return <>
    <div className="page-title-row"><div><div className="eyebrow">MAKE THIS SPACE YOURS</div><h1>Settings</h1><p className="muted">Profile preferences and local data.</p></div></div>
    <div className="settings-layout">
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><UserRound size={17} /></span><div><h2>Profile</h2><p>Profile selection is shared with friends using this server. It is not account authentication.</p></div></div><form className="settings-form" onSubmit={saveName}><label className="field"><span>Display name</span><input required maxLength={40} value={name} onChange={event => setName(event.target.value)} /></label><button className="button button-quiet" type="submit"><Check size={14} /> Save name</button></form></section>
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><Sun size={17} /></span><div><h2>Appearance</h2><p>Choose the theme that feels comfortable.</p></div></div><div className="theme-choices"><button className={state.theme === 'dark' ? 'selected' : ''} onClick={() => setTheme('dark')}><span className="theme-preview dark-preview"><Moon size={18} /></span><b>Dark</b>{state.theme === 'dark' && <Check size={15} />}</button><button className={state.theme === 'light' ? 'selected' : ''} onClick={() => setTheme('light')}><span className="theme-preview light-preview"><Sun size={18} /></span><b>Light</b>{state.theme === 'light' && <Check size={15} />}</button></div></section>
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><Users size={17} /></span><div><h2>Friend profiles</h2><p>{state.profiles.length} profiles · each profile's records are separate in MongoDB</p></div></div><div className="profile-settings-list">{state.profiles.map(item => <div className="profile-settings-row" key={item.id}><span className="settings-avatar">{item.name.charAt(0).toUpperCase()}</span><div><b>{item.name}</b><small>{item.id === profile.id ? 'Selected profile' : 'Available on this server'}</small></div><button className="icon-button danger-hover" aria-label={`Delete ${item.name}`} onClick={() => { if (window.confirm(`Delete ${item.name} and all their habits, logs, and tasks?`)) { deleteProfile(item.id); notify('Profile deleted', 'info') } }}><Trash2 size={14} /></button></div>)}</div><div className="local-notice"><Users size={15} /> Profiles are not secure accounts. Anyone with server access can select a profile. Do not store sensitive data.</div></section>
      <section className="card settings-card"><div className="settings-section-heading"><span className="settings-icon"><Download size={17} /></span><div><h2>Previous browser data</h2><p>Existing LocalStorage data is left untouched when connecting the backend.</p></div></div><div className="data-actions"><div><b>Download local backup</b><span>Export the old browser profile file before you migrate any records.</span></div><button className="button button-quiet" onClick={exportLegacy}><Download size={14} /> Export JSON</button></div></section>
      <section className="settings-footnote"><b>About profile selection</b><p>Profile selection is a shared workspace switch, not authentication. Records are stored in MongoDB and can be accessed by anyone who can reach this server. Keep Atlas credentials private and avoid sensitive data.</p></section>
    </div>
  </>
}
