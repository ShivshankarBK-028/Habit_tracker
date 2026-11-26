import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, Check, Flame, Pencil, Plus, SkipForward, Target, Trash2, X, Minus } from 'lucide-react'
import { EmptyState, Field, Modal } from '../components/Modal'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../components/Toast'
import { dateFromToday, dateRange, isScheduled, localDate, statusFor, streakFor } from '../services/metrics'
import { emptyHabit } from '../services/storage'
import type { Habit, HabitFrequency } from '../types/models'

const categories = ['Health', 'Fitness', 'Career', 'Education', 'Personal']
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
type HistoryRange = 'week' | 'month'

export default function HabitsPage() {
  const { data, saveHabit, deleteHabit, logHabit, clearHabitLog } = useAppData()
  const { notify } = useToast()
  const [editing, setEditing] = useState<Habit | null>(null)
  const [noteHabit, setNoteHabit] = useState<Habit | null>(null)
  const [range, setRange] = useState<HistoryRange>('week')
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    if (new URLSearchParams(location.search).has('new')) {
      setEditing(emptyHabit())
      navigate('/habits', { replace: true })
    }
  }, [location.search, navigate])
  const today = localDate()
  const habitsToday = data.habits.filter(habit => isScheduled(habit, today))

  const save = (habit: Habit) => { const updating = data.habits.some(item => item.id === habit.id); saveHabit(habit); setEditing(null); notify(updating ? 'Habit updated' : 'Habit created') }
  const remove = (habit: Habit) => {
    if (window.confirm(`Delete “${habit.name}” and its history? This cannot be undone.`)) { deleteHabit(habit.id); notify('Habit deleted', 'info') }
  }

  return <>
    <div className="page-title-row"><div><div className="eyebrow">BUILD A ROUTINE THAT FITS</div><h1>Habits</h1><p className="muted">Small actions, repeated with intention.</p></div><button className="button button-primary" onClick={() => setEditing(emptyHabit())}><Plus size={16} /> New habit</button></div>
    <div className="habit-summary-strip"><div><Target size={17} /><span><b>{data.habits.length}</b> habits in your routine</span></div><div><Flame size={17} /><span><b>{habitsToday.filter(habit => habit.logs[today]?.status === 'completed').length}</b> completed today</span></div></div>
    {data.habits.length === 0 ? <EmptyState title="Start with one small habit" message="Choose something simple that you can repeat. You can adjust your schedule as you go." action={<button className="button button-primary" onClick={() => setEditing(emptyHabit())}><Plus size={15} /> Create a habit</button>} /> : <section className="habit-list">
      {data.habits.map(habit => {
        const streak = streakFor(habit)
        const status = statusFor(habit, today)
        return <article className="habit-card card" key={habit.id}>
          <div className="habit-main"><div className={`habit-symbol ${habit.type}`}><Target size={18} /></div><div className="habit-title"><div className="habit-name-line"><h3>{habit.name}</h3><span className="category-tag">{habit.category}</span><span className={`type-tag ${habit.type}`}>{habit.type}</span></div><p>{habit.description || 'No description added.'}</p><div className="habit-meta"><span>{scheduleLabel(habit)}</span>{habit.target && <span>· {habit.target}</span>}<span>· {streak.current} day streak</span><span>· {streak.total} successful days</span></div></div><div className="habit-actions"><button className="icon-button" title="Edit habit" aria-label={`Edit ${habit.name}`} onClick={() => setEditing(habit)}><Pencil size={15} /></button><button className="icon-button danger-hover" title="Delete habit" aria-label={`Delete ${habit.name}`} onClick={() => remove(habit)}><Trash2 size={15} /></button></div></div>
          <div className="habit-bottom"><div className="status-actions" aria-label={`${habit.name} status today`}>
            <button className={`status-choice complete${status === 'completed' ? ' selected' : ''}`} onClick={() => status === 'completed' ? clearHabitLog(habit.id, today) : logHabit(habit.id, today, 'completed')}><Check size={13} /> {habit.type === 'negative' ? 'Avoided' : 'Done'}</button>
            <button className={`status-choice skip${status === 'skipped' ? ' selected' : ''}`} onClick={() => status === 'skipped' ? clearHabitLog(habit.id, today) : logHabit(habit.id, today, 'skipped')}><SkipForward size={13} /> Skip</button>
            <button className={`status-choice miss${status === 'missed' ? ' selected' : ''}`} onClick={() => status === 'missed' ? clearHabitLog(habit.id, today) : logHabit(habit.id, today, 'missed')}><X size={13} /> Missed</button>
            <button className={`status-choice skip${status === 'partial' ? ' selected' : ''}`} onClick={() => status === 'partial' ? clearHabitLog(habit.id, today) : logHabit(habit.id, today, 'partial')}><Minus size={13} /> Partial</button>
            <button className="text-button note-button" onClick={() => setNoteHabit(habit)}>{habit.logs[today]?.note ? 'Edit note' : 'Add note'}</button>
          </div><div className="habit-card-status"><span className={`status-badge ${status}`}>{status === 'pending' ? 'Not logged' : status}</span><span className="streak-mini"><Flame size={13} /> {streak.longest} best</span></div></div>
          <HabitHistory habit={habit} range={range} />
        </article>
      })}
    </section>}
    <div className="history-toolbar"><div><CalendarDays size={16} /><div><b>History</b><span>Explore your consistency over time</span></div></div><div className="segmented"><button className={range === 'week' ? 'active' : ''} onClick={() => setRange('week')}>Week</button><button className={range === 'month' ? 'active' : ''} onClick={() => setRange('month')}>Month</button></div></div>
    <HabitHeatmap habits={data.habits} />
    {editing && <HabitForm habit={editing} onClose={() => setEditing(null)} onSave={save} />}
    {noteHabit && <NoteForm habit={noteHabit} onClose={() => setNoteHabit(null)} onSave={note => { const status = noteHabit.logs[today]?.status ?? null; if (!status && !note.trim()) clearHabitLog(noteHabit.id, today); else logHabit(noteHabit.id, today, status, note.trim()); setNoteHabit(null); notify('Daily note saved') }} />}
  </>
}

function HabitHistory({ habit, range }: { habit: Habit; range: HistoryRange }) {
  const today = localDate()
  const dates = useMemo(() => dateRange(dateFromToday(range === 'week' ? -6 : -29), today), [range, today])
  return <div className="habit-history"><span className="history-caption">{range === 'week' ? 'LAST 7 DAYS' : 'LAST 30 DAYS'}</span><div className="history-cells">{dates.map(date => {
    const state = statusFor(habit, date)
    return <span key={date} className={`history-cell ${state}`} title={`${date}: ${state}`} />
  })}</div></div>
}

function HabitHeatmap({ habits }: { habits: Habit[] }) {
  const dates = useMemo(() => dateRange(dateFromToday(-55), localDate()), [])
  if (!habits.length) return <div className="heatmap-empty">Your activity heatmap will fill in as you log habits.</div>
  return <div className="heatmap-card card"><div className="heatmap-months"><span>{new Intl.DateTimeFormat('en', { month: 'short' }).format(new Date(`${dates[0]}T12:00:00`))}</span><span>This month</span></div><div className="heatmap-grid">{dates.map(date => {
    const scheduled = habits.filter(habit => isScheduled(habit, date))
    const done = scheduled.filter(habit => habit.logs[date]?.status === 'completed').length
    const level = scheduled.length ? Math.min(4, Math.ceil((done / scheduled.length) * 4)) : 0
    return <span key={date} className={`heatmap-day level-${level}`} title={`${date}: ${done}/${scheduled.length} habits complete`} />
  })}</div><div className="heatmap-legend"><span>Less</span>{[0, 1, 2, 3, 4].map(level => <i className={`heatmap-day level-${level}`} key={level} />)}<span>More</span></div></div>
}

function HabitForm({ habit, onClose, onSave }: { habit: Habit; onClose: () => void; onSave: (habit: Habit) => void }) {
  const [draft, setDraft] = useState(habit)
  const [scheduleError, setScheduleError] = useState('')
  const update = (key: keyof Habit, value: Habit[keyof Habit]) => setDraft(current => ({ ...current, [key]: value }))
  const toggleDay = (day: number) => { update('days', draft.days.includes(day) ? draft.days.filter(item => item !== day) : [...draft.days, day].sort()); setScheduleError('') }
  return <Modal title={habit.name ? 'Edit habit' : 'Create a habit'} onClose={onClose}>
    <form className="form-grid" onSubmit={event => { event.preventDefault(); if (draft.frequency === 'custom' && draft.days.length === 0) { setScheduleError('Choose at least one day for this schedule.'); return } if (!draft.name.trim()) return; onSave({ ...draft, name: draft.name.trim() }) }}>
      <Field label="Habit name"><input autoFocus required maxLength={60} value={draft.name} onChange={event => update('name', event.target.value)} placeholder="e.g. Morning stretch" /></Field>
      <Field label="Description"><textarea rows={2} maxLength={240} value={draft.description} onChange={event => update('description', event.target.value)} placeholder="What does this habit mean to you?" /></Field>
      <div className="form-row"><Field label="Category"><select value={draft.category} onChange={event => update('category', event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></Field><Field label="Habit type"><select value={draft.type} onChange={event => update('type', event.target.value as Habit['type'])}><option value="positive">Positive habit</option><option value="negative">Avoid a behavior</option></select></Field></div>
      <div className="form-row"><Field label="Frequency"><select value={draft.frequency} onChange={event => update('frequency', event.target.value as HabitFrequency)}><option value="daily">Every day</option><option value="weekdays">Weekdays</option><option value="weekends">Weekends</option><option value="custom">Choose days</option></select></Field><Field label="Target (optional)"><input maxLength={40} value={draft.target} onChange={event => update('target', event.target.value)} placeholder="20 minutes, 8 glasses…" /></Field></div>
      {draft.frequency === 'custom' && <div><div className="day-picker">{weekdays.map((day, index) => <button type="button" className={draft.days.includes(index) ? 'selected' : ''} key={day} onClick={() => toggleDay(index)}>{day}</button>)}</div>{scheduleError && <p className="form-error">{scheduleError}</p>}</div>}
      <Field label="Start date"><input type="date" required value={draft.startDate} onChange={event => update('startDate', event.target.value)} /></Field>
      <label className="active-toggle"><input type="checkbox" checked={draft.active !== false} onChange={event => update('active', event.target.checked)} /> Habit is active</label>
      <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">Save habit</button></div>
    </form>
  </Modal>
}

function NoteForm({ habit, onClose, onSave }: { habit: Habit; onClose: () => void; onSave: (note: string) => void }) {
  const [note, setNote] = useState(habit.logs[localDate()]?.note ?? '')
  return <Modal title={`Daily note · ${habit.name}`} onClose={onClose}><form className="form-grid" onSubmit={event => { event.preventDefault(); onSave(note) }}><Field label="Note for today"><textarea autoFocus rows={4} maxLength={500} value={note} onChange={event => setNote(event.target.value)} placeholder="Add a note about today…" /></Field><div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">Save note</button></div></form></Modal>
}

function scheduleLabel(habit: Habit) {
  if (habit.frequency === 'daily') return 'Every day'
  if (habit.frequency === 'weekdays') return 'Weekdays'
  if (habit.frequency === 'weekends') return 'Weekends'
  return habit.days.length ? habit.days.map(day => weekdays[day]).join(', ') : 'Choose days'
}
