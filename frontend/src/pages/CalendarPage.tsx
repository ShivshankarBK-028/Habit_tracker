import { useMemo, useState } from 'react'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Circle, Target } from 'lucide-react'
import { EmptyState, Field, Modal } from '../components/Modal'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../components/Toast'
import { activityForDate, isScheduled, localDate } from '../services/metrics'

export default function CalendarPage() {
  const { data, logHabit, clearHabitLog, toggleTask } = useAppData()
  const { notify } = useToast()
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(localDate())
  const [noteHabitId, setNoteHabitId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const title = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month)
  const monthDays = new Date(year, monthIndex + 1, 0).getDate()
  const firstWeekday = (new Date(year, monthIndex, 1).getDay() + 6) % 7
  const cells = useMemo(() => [...Array(firstWeekday).fill(null), ...Array.from({ length: monthDays }, (_, index) => index + 1)], [firstWeekday, monthDays])
  const selectedItems = activityForDate(data.habits, data.tasks, selected)
  const selectMonth = (offset: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + offset, 1)
    setMonth(next)
    setSelected(localDate(new Date(next.getFullYear(), next.getMonth(), 1)))
  }

  return <>
    <div className="page-title-row"><div><div className="eyebrow">A VIEW OF YOUR DAYS</div><h1>Calendar</h1><p className="muted">Scheduled habits and task due dates, all in one place.</p></div><button className="button button-quiet" onClick={() => { setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)); setSelected(localDate()) }}>Today</button></div>
    <div className="calendar-layout">
      <section className="card month-card"><div className="month-toolbar"><div><h2>{title}</h2><span className="muted">{monthDays} days</span></div><div className="month-controls"><button className="icon-button" aria-label="Previous month" onClick={() => selectMonth(-1)}><ChevronLeft size={17} /></button><button className="icon-button" aria-label="Next month" onClick={() => selectMonth(1)}><ChevronRight size={17} /></button></div></div>
        <div className="calendar-grid weekday-head">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}</div>
        <div className="calendar-grid month-days">{cells.map((day, index) => {
          if (!day) return <div key={`blank-${index}`} className="calendar-blank" />
          const date = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
          const habits = data.habits.filter(habit => isScheduled(habit, date))
          const done = habits.filter(habit => habit.logs[date]?.status === 'completed').length
          const tasks = data.tasks.filter(task => task.dueDate === date)
          const active = selected === date
          return <button key={date} className={`calendar-date${active ? ' selected' : ''}${date === localDate() ? ' today' : ''}`} onClick={() => setSelected(date)} aria-label={`${date}, ${done} habits complete, ${tasks.length} tasks due`}><span>{day}</span><span className="calendar-marks">{habits.length > 0 && <i className={`calendar-dot habit-dot ${done === habits.length ? 'all-done' : ''}`} />}{tasks.length > 0 && <i className="calendar-dot task-dot" />}</span></button>
        })}</div>
        <div className="calendar-legend"><span><i className="calendar-dot habit-dot" /> Habit day</span><span><i className="calendar-dot task-dot" /> Task due</span><span><i className="calendar-dot habit-dot all-done" /> All habits done</span></div>
      </section>
      <aside className="card selected-day-card"><div className="selected-date-title"><div><div className="eyebrow">SELECTED DAY</div><h2>{new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${selected}T12:00:00`))}</h2></div><CalendarDays size={18} /></div>
        <div className="date-summary"><span><b>{selectedItems.doneHabits.length}</b> / {selectedItems.scheduled.length} habits complete</span><span><b>{selectedItems.tasks.length}</b> tasks due</span></div>
        <div className="day-activity-list"><h3><Target size={14} /> Habits</h3>{selectedItems.scheduled.length ? selectedItems.scheduled.map(habit => <div className="day-activity-row" key={habit.id}><div className="day-activity-copy"><b>{habit.name}</b><small>{habit.logs[selected]?.status ?? (habit.logs[selected]?.note ? 'Note only' : selected < localDate() ? 'Not logged' : 'Pending')}</small></div><button className="text-button calendar-note-link" onClick={() => { setNoteHabitId(habit.id); setNote(habit.logs[selected]?.note ?? '') }}>{habit.logs[selected]?.note ? 'Note' : '+ Note'}</button><select aria-label={`${habit.name} status`} value={habit.logs[selected]?.status ?? ''} onChange={event => { if (!event.target.value) clearHabitLog(habit.id, selected); else logHabit(habit.id, selected, event.target.value as 'completed' | 'skipped' | 'missed', habit.logs[selected]?.note ?? ''); notify('Habit history updated') }}><option value="">Pending</option><option value="completed">Done</option><option value="skipped">Skipped</option><option value="missed">Missed</option></select></div>) : <p className="day-empty">No habits scheduled.</p>}
          <h3 className="day-task-heading"><Check size={14} /> Tasks</h3>{selectedItems.tasks.length ? selectedItems.tasks.map(task => <div className="day-activity-row" key={task.id}><div className="day-activity-copy"><b className={task.completed ? 'line-through' : ''}>{task.title}</b><small>{task.priority} priority · {task.completed ? 'Completed' : 'Open'}</small></div><button className={`task-check${task.completed ? ' checked' : ''}`} aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`} onClick={() => { toggleTask(task.id); notify(task.completed ? 'Task reopened' : 'Task completed') }}>{task.completed ? <Check size={13} /> : <Circle size={15} />}</button></div>) : <p className="day-empty">No tasks due this day.</p>}</div>
      </aside>
    </div>
    {data.habits.length === 0 && data.tasks.length === 0 && <EmptyState title="Your calendar is ready" message="Create habits and tasks to see your plans and history here." />}
    {noteHabitId && <Modal title={`Daily note · ${data.habits.find(habit => habit.id === noteHabitId)?.name ?? 'Habit'}`} onClose={() => setNoteHabitId(null)}><form className="form-grid" onSubmit={event => { event.preventDefault(); const habit = data.habits.find(item => item.id === noteHabitId); if (habit) { const status = habit.logs[selected]?.status ?? null; if (!status && !note.trim()) clearHabitLog(habit.id, selected); else logHabit(habit.id, selected, status, note.trim()); notify('Daily note saved') } setNoteHabitId(null) }}><Field label={`Note for ${new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${selected}T12:00:00`))}`}><textarea autoFocus rows={4} maxLength={500} value={note} onChange={event => setNote(event.target.value)} placeholder="Add a note about this day…" /></Field><div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setNoteHabitId(null)}>Cancel</button><button className="button button-primary">Save note</button></div></form></Modal>}
  </>
}
