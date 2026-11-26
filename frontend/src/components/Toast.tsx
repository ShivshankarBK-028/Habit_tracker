import { createContext, useCallback, useContext, useState } from 'react'
import { Check, Info, X } from 'lucide-react'

type ToastKind = 'success' | 'info' | 'error'
interface ToastItem { id: number; message: string; kind: ToastKind }
interface ToastApi { notify: (message: string, kind?: ToastKind) => void }
const ToastContext = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const notify = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random()
    setItems(current => [...current, { id, message, kind }])
    window.setTimeout(() => setItems(current => current.filter(item => item.id !== id)), 3200)
  }, [])
  return <ToastContext.Provider value={{ notify }}>{children}<div className="toast-stack" aria-live="polite">{items.map(item => <div className={`toast toast-${item.kind}`} key={item.id}><span className="toast-icon">{item.kind === 'success' ? <Check size={15} /> : <Info size={15} />}</span>{item.message}<button aria-label="Dismiss notification" onClick={() => setItems(current => current.filter(value => value.id !== item.id))}><X size={14} /></button></div>)}</div></ToastContext.Provider>
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
