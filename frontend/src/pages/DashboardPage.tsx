import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, Check, Circle, Flame, Plus, Target } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EmptyState } from '../components/Modal'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../components/Toast'
import { dailyHabitStats, localDate, recentEvents, streakFor, taskCounts, weeklyTrend, weeklyHabitPercent } from '../services/metrics'

export default function DashboardPage() {
  const { data, logHabit, clearHabitLog, toggleTask, profile } = useAppData()
  const { notify } = useToast()
  const today = localDate()
  const daily = dailyHabitStats(data.habits)
  const tasks = taskCounts(data.tasks)
  const tasksToday = [...tasks.dueToday, ...tasks.completedToday.filter(task => !tasks.dueToday.some(due => due.id === task.id))]
  const tasksCompletedToday = tasksToday.filter(task => task.completed).length
  const week = useMemo(() => weeklyTrend(data), [data])
  const consistency = weeklyHabitPercent(data.habits)
  const currentStreak = Math.max(0, ...data.habits.map(habit => streakFor(habit).current))
  const activity = recentEvents(data)
  const first = profile?.name.split(' ')[0] ?? 'there'

  return <>
    <div className="page-title-row dashboard-heading"><div><div className="eyebrow">{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${today}T12:00:00`)).toUpperCase()}</div><h1>Good day, {first}.</h1><p className="muted">Your progress, at a glance.</p></div><div className="quick-actions"><Link className="button button-quiet" to="/habits?new=1"><Plus size={15} /> Add habit</Link><Link className="button button-primary" to="/tasks?new=1"><Plus size={15} /> Add task</Link></div></div>
    <section className="dashboard-stats">
      <Stat label="Habits today" value={`${daily.completed}/${daily.scheduled.length}`} caption={`${daily.percent}% of today's routine`} icon={<Target size={17} />} progress={daily.percent} />
      <Stat label="Today's tasks" value={tasksToday.length ? `${tasksCompletedToday}/${tasksToday.length}` : '—'} caption={tasksToday.length ? `${Math.round(tasksCompletedToday / tasksToday.length * 100)}% completed today` : 'No tasks due today'} icon={<Check size={17} />} progress={tasksToday.length ? Math.round(tasksCompletedToday / tasksToday.length * 100) : 0} />
      <Stat label="Weekly consistency" value={`${consistency}%`} caption="Scheduled habits completed" icon={<Activity size={17} />} progress={consistency} />
      <Stat label="Best current streak" value={`${currentStreak}d`} caption="Across your active habits" icon={<Flame size={17} />} />
    </section>

    <div className="dashboard-columns">
      <section className="card dashboard-card today-card"><div className="section-heading"><div><h2>Today's habits</h2><p className="muted">Keep your rhythm moving</p></div><Link className="arrow-link" to="/habits">All habits <ArrowRight size={14} /></Link></div>
        {daily.scheduled.length ? <div className="today-habit-list">{daily.scheduled.slice(0, 5).map(habit => {
          const status = habit.logs[today]?.status
          return <div className="today-habit-row" key={habit.id}><button className={`task-check${status === 'completed' ? ' checked' : ''}`} aria-label={`${status === 'completed' ? 'Undo' : 'Complete'} ${habit.name}`} onClick={() => { if (status === 'completed') clearHabitLog(habit.id, today); else logHabit(habit.id, today, 'completed'); notify(status === 'completed' ? 'Habit mark removed' : 'Habit marked complete') }}>{status === 'completed' ? <Check size={14} /> : <Circle size={16} />}</button><div className="today-habit-copy"><b>{habit.name}</b><small>{habit.category}{habit.target ? ` · ${habit.target}` : ''}</small></div><span className={`status-badge ${status ?? 'pending'}`}>{status ?? 'pending'}</span></div>
        })}{daily.scheduled.length > 5 && <Link className="show-more" to="/habits">+ {daily.scheduled.length - 5} more habits</Link>}</div> : <EmptyState title="No habits scheduled today" message="Add a habit and choose the days you want to practice it." action={<Link className="button button-quiet" to="/habits">Explore habits</Link>} />}
      </section>

      <section className="card dashboard-card today-tasks-card"><div className="section-heading"><div><h2>Today's tasks</h2><p className="muted">{tasks.dueToday.filter(task => !task.completed).length} still on your list</p></div><Link className="arrow-link" to="/tasks">All tasks <ArrowRight size={14} /></Link></div>
        {tasksToday.length ? <div className="today-habit-list">{tasksToday.slice(0, 5).map(task => <div className={`today-habit-row${task.completed ? ' row-completed' : ''}`} key={task.id}><button className={`task-check${task.completed ? ' checked' : ''}`} aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`} onClick={() => { toggleTask(task.id); notify(task.completed ? 'Task reopened' : 'Task completed') }}>{task.completed ? <Check size={14} /> : <Circle size={16} />}</button><div className="today-habit-copy"><b>{task.title}</b><small>{task.category}{task.priority === 'High' ? ' · High priority' : ''}</small></div><span className={`priority-dot ${task.priority.toLowerCase()}`} /> </div>)}</div> : <EmptyState title="Nothing due today" message="Make a short list to give your day some direction." action={<Link className="button button-quiet" to="/tasks">Open tasks</Link>} />}
      </section>
    </div>

    <div className="dashboard-columns lower-dashboard">
      <section className="card dashboard-card chart-card"><div className="section-heading"><div><h2>Your week</h2><p className="muted">Habit consistency by day</p></div><Link className="arrow-link" to="/analytics">Details <ArrowRight size={14} /></Link></div>
        {data.habits.some(habit => Object.keys(habit.logs).length > 0) ? <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><BarChart data={week} margin={{ top: 12, right: 6, left: -22, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" /><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} /><YAxis axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={value => `${value}%`} tick={{ fill: 'var(--muted)', fontSize: 9 }} /><Tooltip cursor={{ fill: 'var(--surface-raised)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 11 }} formatter={(value) => [`${value}%`, 'Completed']} /><Bar dataKey="habits" fill="var(--accent)" radius={[5, 5, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div> : <div className="chart-empty"><Activity size={19} /><b>Your weekly view will build here</b><span>Log a few habits to see your rhythm.</span></div>}
      </section>
      <section className="card dashboard-card activity-card"><div className="section-heading"><div><h2>Recent activity</h2><p className="muted">Small steps add up</p></div></div>{activity.length ? <div className="activity-list">{activity.map(item => <div className="activity-row" key={item.id}><span className={`activity-icon ${item.kind}`}>{item.kind === 'habit' ? <Target size={14} /> : <Check size={14} />}</span><div><b>{item.title}</b><small>{item.detail}</small></div><time>{relativeDate(item.date)}</time></div>)}</div> : <div className="activity-empty">Your completed habits and tasks will show up here.</div>}</section>
    </div>
  </>
}

function Stat({ label, value, caption, icon, progress }: { label: string; value: string; caption: string; icon: React.ReactNode; progress?: number }) {
  return <article className="card overview-stat"><div className="stat-top"><span>{label}</span><span className="stat-icon">{icon}</span></div><strong>{value}</strong><small>{caption}</small>{progress !== undefined && <div className="stat-progress"><i style={{ width: `${progress}%` }} /></div>}</article>
}

function relativeDate(date: string) {
  const diff = Math.round((new Date(`${date}T12:00:00`).getTime() - new Date(`${localDate()}T12:00:00`).getTime()) / 86400000)
  if (diff === 0) return 'Today'
  if (diff === -1) return 'Yesterday'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`))
}
