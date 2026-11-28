import { useEffect, useState } from 'react'
import { ArrowUpRight, Flame, ListChecks, Target, Users } from 'lucide-react'
import { friendsApi, type FriendSummary, type GroupSummary } from '../services/backend'

export default function FriendsPage() {
  const [friends, setFriends] = useState<FriendSummary[]>([])
  const [group, setGroup] = useState<GroupSummary | null>(null)
  const [selected, setSelected] = useState<FriendSummary | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { void Promise.all([friendsApi.list(), friendsApi.group()]).then(([members, summary]) => { setFriends(members); setGroup(summary) }).catch(e => setError(e instanceof Error ? e.message : 'Could not load friends.')) }, [])
  return <>
    <div className="page-title-row"><div><div className="eyebrow">KEEP EACH OTHER GOING</div><h1>Friends</h1><p className="muted">A quick look at everyone’s consistency this week.</p></div></div>
    {error && <div className="api-error" role="alert">{error}</div>}
    {group && <div className="dashboard-stats friends-group-stats"><div className="overview-stat"><span><Users size={15} /> FRIENDS</span><strong>{group.memberCount}</strong><small>private group members</small></div><div className="overview-stat"><span><Target size={15} /> WEEKLY CONSISTENCY</span><strong>{group.averageWeeklyConsistencyPercent}%</strong><small>group average</small></div><div className="overview-stat"><span><ListChecks size={15} /> TASKS DONE</span><strong>{group.completedTasksThisWeek}</strong><small>completed this week</small></div></div>}
    <div className="friends-grid">{friends.map(friend => <button key={friend.userId} className="card friend-card" onClick={() => setSelected(friend)}><div className="friend-card-heading"><span className="profile-avatar">{friend.username.slice(0,1).toUpperCase()}</span><div><b>{friend.username}</b><small>Member progress</small></div><ArrowUpRight size={15} /></div><div className="friend-stats"><span><Flame size={14} /> Current streak</span><b>{friend.currentStreak} days</b><span>Longest streak</span><b>{friend.longestStreak} days</b><span>Today’s habits</span><b>{friend.todayCompletionPercent}%</b><span>This week’s tasks</span><b>{friend.completedTasksThisWeek}</b></div><div className="friend-progress-label"><span>Weekly consistency</span><b>{friend.weeklyConsistencyPercent}%</b></div><div className="progress-track"><i style={{ width: `${friend.weeklyConsistencyPercent}%` }} /></div></button>)}</div>
    {selected && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null) }}><section className="modal card" role="dialog" aria-modal="true" aria-label={`${selected.username} progress`}><div className="modal-header"><h2>{selected.username}’s progress</h2><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close">×</button></div><p className="muted">Progress summary only. Private habit notes and task descriptions are not shared.</p><div className="friend-detail-grid"><div><small>Current streak</small><b>{selected.currentStreak} days</b></div><div><small>Longest streak</small><b>{selected.longestStreak} days</b></div><div><small>Today completed</small><b>{selected.todayCompletionPercent}%</b></div><div><small>Weekly consistency</small><b>{selected.weeklyConsistencyPercent}%</b></div><div><small>Tasks this week</small><b>{selected.completedTasksThisWeek}</b></div></div></section></div>}
  </>
}
