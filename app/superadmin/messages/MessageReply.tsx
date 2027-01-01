'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function MessageReply({ messageId, senderEmail }: { messageId: string; senderEmail: string }) {
  const [open, setOpen] = useState(false)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const router = useRouter()

  async function send() {
    if (!body.trim()) { setMsg({ text: 'Write a reply first', ok: false }); return }
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/superadmin/messages/${messageId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: body.trim() }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to send', ok: false }); return }
      setMsg({ text: '✅ Reply sent!', ok: true })
      setBody('')
      setTimeout(() => { setOpen(false); router.refresh() }, 1200)
    } catch (e: any) { setMsg({ text: e.message, ok: false }) }
    finally { setLoading(false) }
  }

  const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, outline: 'none', boxSizing: 'border-box', background: '#fff' }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        style={{ padding: '7px 14px', background: open ? '#f1f5f9' : 'linear-gradient(135deg,#2563eb,#4f46e5)', color: open ? '#374151' : '#fff', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}
      >
        {open ? '✕ Close' : '✉️ Reply by email'}
      </button>
      {open && (
        <div style={{ marginTop: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>Sending to <strong>{senderEmail}</strong> from support@campusdeskaktu.online</div>
          <textarea value={body} onChange={e => setBody(e.target.value)} rows={5} placeholder="Type your reply…" style={{ ...inp, resize: 'vertical' }} />
          {msg && <div style={{ marginTop: 10, fontSize: 13, fontWeight: 600, color: msg.ok ? '#16a34a' : '#dc2626' }}>{msg.ok ? '✅' : '❌'} {msg.text}</div>}
          <button onClick={send} disabled={loading}
            style={{ marginTop: 10, padding: '10px 22px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Sending…' : '📨 Send Reply'}
          </button>
        </div>
      )}
    </div>
  )
}
