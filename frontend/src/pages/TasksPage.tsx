import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, Check, Circle, Clock3, ListFilter, Pencil, Plus, Trash2 } from 'lucide-react'
import { EmptyState, Field, Modal } from '../components/Modal'
import { useAppData } from '../context/AppDataContext'
import { useToast } from '../components/Toast'
import { localDate, taskCounts } from '../services/metrics'
import { createId, emptyTask } from '../services/storage'
import type { Priority, Task } from '../types/models'

type Filter = 'all' | 'today' | 'upcoming' | 'completed' | 'overdue'
const categories = ['Personal', 'Health', 'Fitness', 'Career', 'Education', 'Other']

export default function TasksPage() {
  const { data, saveTask, deleteTask, toggleTask } = useAppData()
  const { notify } = useToast()
  const [editing, setEditing] = useState<Task | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    if (new URLSearchParams(location.search).has('new')) {
      setEditing(emptyTask())
      navigate('/tasks', { replace: true })
    }
  }, [location.search, navigate])
  const counts = taskCounts(data.tasks)

  const filtered = useMemo(() => data.tasks.filter(task => {
    const today = localDate()
    if (filter === 'today' && task.dueDate !== today) return false
    if (filter === 'upcoming' && (!task.dueDate || task.dueDate <= today || task.completed)) return false
    if (filter === 'completed' && !task.completed) return false
    if (filter === 'overdue' && (task.completed || !task.dueDate || task.dueDate >= today)) return false
    if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
    if (categoryFilter !== 'all' && task.category !== categoryFilter) return false
    return true
  }).sort((a, b) => Number(a.completed) - Number(b.completed) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999')), [data.tasks, filter, priorityFilter, categoryFilter])

  const save = (task: Task) => { const updating = data.tasks.some(item => item.id === task.id); saveTask(task); setEditing(null); notify(updating ? 'Task updated' : 'Task created') }
  const remove = (task: Task) => { if (window.confirm(`Delete “${task.title}”? This cannot be undone.`)) { deleteTask(task.id); notify('Task deleted', 'info') } }

  return <>
    <div className="page-title-row"><div><div className="eyebrow">MAKE SPACE FOR WHAT MATTERS</div><h1>Tasks</h1><p className="muted">A clear next step is a good place to start.</p></div><button className="button button-primary" onClick={() => setEditing(emptyTask())}><Plus size={16} /> New task</button></div>
    <div className="task-stats"><div className="card"><span>Open</span><b>{counts.pending.length}</b></div><div className="card"><span>Due today</span><b>{counts.dueToday.filter(task => !task.completed).length}</b></div><div className="card overdue-stat"><span>Overdue</span><b>{counts.overdue.length}</b></div><div className="card"><span>Completed</span><b>{counts.completed.length}</b></div></div>
    <div className="task-toolbar"><div className="segmented task-filters">{(['all', 'today', 'upcoming', 'completed', 'overdue'] as Filter[]).map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{filterLabel(value)}{value === 'overdue' && counts.overdue.length > 0 && <i>{counts.overdue.length}</i>}</button>)}</div><div className="filter-selects"><ListFilter size={15} /><select aria-label="Filter by priority" value={priorityFilter} onChange={event => setPriorityFilter(event.target.value)}><option value="all">All priorities</option>{(['High', 'Medium', 'Low'] as Priority[]).map(priority => <option key={priority}>{priority}</option>)}</select><select aria-label="Filter by category" value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}><option value="all">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}</select></div></div>
    {filtered.length === 0 ? <EmptyState title={data.tasks.length ? 'No tasks match this view' : 'Your list is clear'} message={data.tasks.length ? 'Try another filter or add a task to this view.' : 'Add a task when something needs your attention.'} action={<button className="button button-primary" onClick={() => setEditing(emptyTask())}><Plus size={15} /> Add a task</button>} /> : <div className="task-list">{filtered.map(task => <article key={task.id} className={`task-card card${task.completed ? ' task-completed' : ''}`}>
      <button className={`task-check${task.completed ? ' checked' : ''}`} aria-label={task.completed ? `Reopen ${task.title}` : `Complete ${task.title}`} onClick={() => { toggleTask(task.id); notify(task.completed ? 'Task reopened' : 'Task completed') }}>{task.completed ? <Check size={15} /> : <Circle size={17} />}</button>
      <div className="task-body"><div className="task-heading"><h3>{task.title}</h3><span className={`priority-tag ${task.priority.toLowerCase()}`}>{task.priority}</span></div>{task.description && <p>{task.description}</p>}<div className="task-meta"><span className={`task-due${task.dueDate && task.dueDate < localDate() && !task.completed ? ' overdue' : ''}`}><CalendarDays size={13} />{task.dueDate ? formatDate(task.dueDate) : 'No due date'}</span><span className="category-tag">{task.category}</span>{task.estimateMinutes && <span><Clock3 size={12} /> {task.estimateMinutes} min</span>}</div>
        {task.subtasks.length > 0 && <div className="subtask-list">{task.subtasks.map(subtask => <button key={subtask.id} className={`subtask${subtask.completed ? ' complete' : ''}`} onClick={() => saveTask({ ...task, subtasks: task.subtasks.map(item => item.id === subtask.id ? { ...item, completed: !item.completed } : item) })}><span>{subtask.completed ? <Check size={11} /> : <Circle size={12} />}</span>{subtask.title}</button>)}</div>}
      </div><div className="task-actions"><button className="icon-button" title="Edit task" aria-label={`Edit ${task.title}`} onClick={() => setEditing(task)}><Pencil size={14} /></button><button className="icon-button danger-hover" title="Delete task" aria-label={`Delete ${task.title}`} onClick={() => remove(task)}><Trash2 size={14} /></button></div>
    </article>)}</div>}
    {editing && <TaskForm task={editing} onClose={() => setEditing(null)} onSave={save} />}
  </>
}

function TaskForm({ task, onClose, onSave }: { task: Task; onClose: () => void; onSave: (task: Task) => void }) {
  const [draft, setDraft] = useState(task)
  const [subtaskText, setSubtaskText] = useState('')
  const update = (key: keyof Task, value: Task[keyof Task]) => setDraft(current => ({ ...current, [key]: value }))
  const addSubtask = () => { if (!subtaskText.trim()) return; update('subtasks', [...draft.subtasks, { id: createId(), title: subtaskText.trim(), completed: false }]); setSubtaskText('') }
  return <Modal title={task.title ? 'Edit task' : 'Create a task'} onClose={onClose} wide>
    <form className="form-grid" onSubmit={event => { event.preventDefault(); if (draft.title.trim()) onSave({ ...draft, title: draft.title.trim() }) }}>
      <Field label="Task title"><input autoFocus required maxLength={100} value={draft.title} onChange={event => update('title', event.target.value)} placeholder="What needs to get done?" /></Field>
      <Field label="Description"><textarea rows={2} maxLength={500} value={draft.description} onChange={event => update('description', event.target.value)} placeholder="Add helpful details" /></Field>
      <div className="form-row three-col"><Field label="Priority"><select value={draft.priority} onChange={event => update('priority', event.target.value as Priority)}><option>Low</option><option>Medium</option><option>High</option></select></Field><Field label="Category"><select value={draft.category} onChange={event => update('category', event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></Field><Field label="Due date"><input type="date" value={draft.dueDate} onChange={event => update('dueDate', event.target.value)} /></Field></div>
      <Field label="Estimated time (minutes)"><input type="number" min="1" max="1440" value={draft.estimateMinutes ?? ''} onChange={event => update('estimateMinutes', event.target.value ? Number(event.target.value) : null)} placeholder="Optional" /></Field>
      <div className="subtask-editor"><div className="field-label">Subtasks <span>Optional steps</span></div><div className="subtask-add"><input value={subtaskText} onChange={event => setSubtaskText(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addSubtask() } }} placeholder="Add a smaller step" /><button type="button" className="button button-quiet" onClick={addSubtask}>Add</button></div>{draft.subtasks.map(item => <div className="subtask-edit-row" key={item.id}><span>{item.title}</span><button type="button" className="text-button" onClick={() => update('subtasks', draft.subtasks.filter(value => value.id !== item.id))}>Remove</button></div>)}</div>
      <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary">Save task</button></div>
    </form>
  </Modal>
}

function filterLabel(filter: Filter) { return ({ all: 'All', today: 'Today', upcoming: 'Upcoming', completed: 'Completed', overdue: 'Overdue' })[filter] }
function formatDate(date: string) { return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(`${date}T12:00:00`)) }
