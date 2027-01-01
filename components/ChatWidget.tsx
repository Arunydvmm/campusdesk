'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

type ResourceCard = {
  id: string
  title: string
  icon: string
  type: string
  subject: string | null
  course: string | null
  semester: string | null
  url: string
}

type Msg = { role: 'user' | 'assistant'; content: string; resources?: ResourceCard[] }

const HIDDEN_PREFIXES = ['/admin', '/superadmin', '/student', '/sign-in', '/sign-up', '/api', '/maintenance', '/track', '/unsubscribe']

// Render text with clickable links for /paths and https:// URLs
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s]+|\/[a-zA-Z0-9][a-zA-Z0-9\-_/?.=&%#]*)/g)
  return (
    <>
      {parts.map((p, i) => {
        if (/^https?:\/\//.test(p)) {
          return <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline break-all">{p}</a>
        }
        if (p.startsWith('/') && p.length > 1 && !p.startsWith('//')) {
          return <Link key={i} href={p} className="text-blue-600 underline">{p}</Link>
        }
        return <span key={i}>{p}</span>
      })}
    </>
  )
}

export default function ChatWidget() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [ready, setReady] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const [disabledMsg, setDisabledMsg] = useState('The AI assistant is currently unavailable. Please browse our study materials or check back later.')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [messages, setMessages] = useState<Msg[]>([])
  const [siteDown, setSiteDown] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const hidden = HIDDEN_PREFIXES.some(p => pathname?.startsWith(p)) || siteDown

  // Maintenance mode rewrites pages server-side, so pathname never shows
  // /maintenance — poll the public flag instead.
  useEffect(() => {
    let stop = false
    const check = () => fetch('/api/maintenance')
      .then(r => r.json())
      .then(d => { if (!stop) setSiteDown(!!d.enabled) })
      .catch(() => {})
    check()
    const t = setInterval(check, 30_000)
    return () => { stop = true; clearInterval(t) }
  }, [])

  useEffect(() => {
    fetch('/api/chat')
      .then(r => r.json())
      .then(d => {
        setEnabled(d.enabled !== false)
        if (d.disabled_message) setDisabledMsg(d.disabled_message)
        setSuggestions(Array.isArray(d.suggestions) ? d.suggestions.slice(0, 4) : [])
        setMessages([{ role: 'assistant', content: d.welcome_message || 'Hi! How can I help you with your AKTU studies?' }])
        setReady(true)
      })
      .catch(() => { setEnabled(true); setReady(true); setMessages([{ role: 'assistant', content: 'Hi! How can I help you with your AKTU studies?' }]) })
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, open])

  if (hidden || !ready) return null

  async function send(text?: string) {
    const msg = (text ?? input).trim()
    if (!msg || loading) return
    const next: Msg[] = [...messages, { role: 'user', content: msg }]
    setMessages(next)
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setMessages(m => [...m, { role: 'assistant', content: data.reply, resources: data.resources }])
    } catch (e: any) {
      setMessages(m => [...m, { role: 'assistant', content: e?.message && e.message !== 'Failed' ? e.message : 'Sorry, I\'m having trouble right now. Please try again in a moment.' }])
    } finally {
      setLoading(false)
    }
  }

  const showSuggestions = messages.length === 1 && suggestions.length > 0

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 sm:bottom-24 sm:right-6 z-50 w-[calc(100vw-2rem)] max-w-sm h-[480px] max-h-[70vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          <div className="bg-gradient-to-r from-blue-700 to-indigo-700 text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="font-bold text-sm">CampusDeskAKTU Assistant</div>
              <div className="text-[11px] opacity-80">{enabled ? 'AKTU study help only' : 'Currently unavailable'}</div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-white/80 hover:text-white text-xl leading-none px-1">×</button>
          </div>
          {!enabled ? (
            <div className="flex-1 flex flex-col items-center justify-center px-6 text-center bg-gray-50">
              <div className="text-4xl mb-3">🤖</div>
              <p className="text-sm text-gray-600 leading-relaxed">{disabledMsg}</p>
              <Link href="/notes" className="mt-4 text-sm font-semibold text-blue-600 hover:underline">Browse study materials →</Link>
            </div>
          ) : (
          <>
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-gray-50">
            {messages.map((m, i) => (
              <div key={i}>
                <div className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${m.role === 'user' ? 'bg-blue-600 text-white rounded-br-sm' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'}`}>
                    {m.role === 'assistant' ? <Linkified text={m.content} /> : m.content}
                  </div>
                </div>
                {m.resources && m.resources.length > 0 && (
                  <div className="mt-2 space-y-1.5 max-w-[92%]">
                    {m.resources.map(r => (
                      <Link
                        key={r.id}
                        href={r.url}
                        className="flex items-center gap-2.5 bg-white border border-gray-200 hover:border-blue-300 hover:shadow-sm rounded-xl px-3 py-2 transition-all"
                      >
                        <span className="text-lg">{r.icon}</span>
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] font-semibold text-gray-800 truncate">{r.title}</span>
                          <span className="block text-[11px] text-gray-500 truncate">
                            {[r.type, r.subject, r.course, r.semester].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <span className="text-blue-600 text-xs font-bold shrink-0">Open →</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {showSuggestions && (
              <div className="flex flex-wrap gap-1.5 pl-1">
                {suggestions.map(s => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-xs bg-white border border-blue-200 text-blue-700 rounded-full px-3 py-1.5 hover:bg-blue-50 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-3 py-2 text-sm text-gray-500">Thinking…</div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
          <div className="border-t border-gray-200 p-2 flex gap-2 bg-white">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
              placeholder="Ask about notes, PYQs, syllabus…"
              className="flex-1 text-sm rounded-xl border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
            <button
              onClick={() => send()}
              disabled={loading || !input.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl px-4 py-2 transition-colors"
            >
              Send
            </button>
          </div>
          </>
          )}
        </div>
      )}
      <button
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close assistant' : 'Open AI assistant'}
        className="fixed bottom-6 right-4 sm:bottom-6 sm:right-6 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg hover:scale-105 transition-transform flex items-center justify-center"
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
      </button>
    </>
  )
}
