import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { chatApi, type ChatMessage } from '../services/backend'
import { authApi, type AuthUser } from '../services/api'

export default function GroupChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [me, setMe] = useState<AuthUser | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const load = async () => { try { const newestFirst = await chatApi.history(); setMessages(newestFirst.reverse()); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Could not load chat.') } }
  useEffect(() => { void authApi.me().then(setMe).catch(() => undefined); void load(); const timer = window.setInterval(() => { void load() }, 4000); return () => window.clearInterval(timer) }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length])
  const send = async (event: React.FormEvent) => { event.preventDefault(); const message = draft.trim(); if (!message || busy) return; setBusy(true); try { await chatApi.send(message); setDraft(''); await load() } catch (e) { setError(e instanceof Error ? e.message : 'Could not send message.') } finally { setBusy(false) } }
  return <>
    <div className="page-title-row"><div><div className="eyebrow">ONE ROOM FOR THE WHOLE GROUP</div><h1>Group Chat</h1><p className="muted">Messages are shared with all members.</p></div></div>
    {error && <div className="api-error" role="alert">{error}</div>}
    <section className="card group-chat"><div className="chat-history" aria-live="polite">{messages.map(message => <article key={message.id} className={`chat-message${message.username === me?.username ? ' own-message' : ''}`}><div className="chat-message-meta"><b>{message.username === me?.username ? 'You' : message.username}</b><time dateTime={message.timestamp}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(message.timestamp))}</time></div><p>{message.message}</p></article>)}{messages.length === 0 && <p className="muted chat-empty">No messages yet. Say hello to your group.</p>}<div ref={endRef} /></div><form className="chat-composer" onSubmit={send}><input aria-label="Message" maxLength={1000} placeholder="Write a message…" value={draft} onChange={event => setDraft(event.target.value)} /><button className="button button-primary" type="submit" disabled={busy || !draft.trim()}><Send size={14} /> Send</button></form><small className="muted chat-limit">Text only · 1,000 characters max</small></section>
  </>
}
