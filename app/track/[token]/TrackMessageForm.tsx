'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function TrackMessageForm({ token, isRejected }: { token: string; isRejected: boolean }) {
  const [message, setMessage] = useState('')
  const [appeal, setAppeal] = useState(isRejected)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const router = useRouter()

  async function send() {
    if (!message.trim()) { setMsg({ text: 'Write a message first', ok: false }); return }
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/track/${token}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim(), appeal }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to send', ok: false }); return }
      setMsg({ text: isRejected && appeal ? '✅ Appeal sent — our team will review it.' : '✅ Message sent — we\'ll reply here and by email.', ok: true })
      setMessage('')
      setTimeout(() => router.refresh(), 800)
    } catch (e: any) { setMsg({ text: e.message, ok: false }) }
    finally { setLoading(false) }
  }

  return (
    <div style={{ marginTop: 24 }}>
      {isRejected && (
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#b91c1c', marginBottom: 10, cursor: 'pointer' }}>
          <input type="checkbox" checked={appeal} onChange={e => setAppeal(e.target.checked)} />
          ⚠️ Appeal — ask the team to reopen this request
        </label>
      )}
      <textarea
        value={message}
        onChange={e => setMessage(e.target.value)}
        rows={4}
        maxLength={2000}
        placeholder={isRejected ? 'Explain why this request should be reopened…' : 'Message the CampusDesk team about this request…'}
        style={{ width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box', resize: 'vertical', background: '#fff' }}
      />
      {msg && (
        <div style={{ marginTop: 8, fontSize: 13, fontWeight: 600, color: msg.ok ? '#16a34a' : '#dc2626' }}>
          {msg.ok ? '✅' : '❌'} {msg.text}
        </div>
      )}
      <button onClick={send} disabled={loading}
        style={{ marginTop: 10, padding: '11px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.7 : 1 }}>
        {loading ? 'Sending…' : isRejected && appeal ? '📨 Send Appeal' : '📨 Send Message'}
      </button>
    </div>
  )
}
