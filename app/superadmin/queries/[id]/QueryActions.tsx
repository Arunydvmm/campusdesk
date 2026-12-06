'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

const STATUSES = ['pending', 'in_progress', 'resolved', 'closed']

export default function QueryActions({ queryId, currentStatus }: { queryId: string; currentStatus: string }) {
  const [response, setResponse] = useState('')
  const [status, setStatus] = useState(currentStatus || 'pending')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const router = useRouter()

  async function submit() {
    if (!response.trim() && status === currentStatus) {
      setMsg({ text: 'Write a response or change the status.', ok: false })
      return
    }
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/admin/queries/${queryId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response: response.trim() || undefined,
          status: status !== currentStatus ? status : undefined,
        }),
      })
      const json = await res.json()
      if (res.ok) {
        setMsg({ text: '✅ Saved!', ok: true })
        setResponse('')
        router.refresh()
      } else {
        setMsg({ text: json.error || 'Failed to save', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setLoading(false) }
  }

  const inp: React.CSSProperties = { width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 24, marginTop: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      <h2 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>Reply to Student</h2>

      <textarea
        value={response}
        onChange={e => setResponse(e.target.value)}
        placeholder="Type your response to the student…"
        rows={5}
        style={{ ...inp, resize: 'vertical' }}
      />

      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' as any }}>
        <label style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Status:</label>
        <select value={status} onChange={e => setStatus(e.target.value)} style={{ ...inp, width: 'auto', padding: '8px 12px' }}>
          {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
        <button
          onClick={submit}
          disabled={loading}
          style={{ marginLeft: 'auto', padding: '11px 26px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: loading ? 'wait' : 'pointer', opacity: loading ? 0.7 : 1 }}
        >
          {loading ? 'Saving…' : 'Send Response'}
        </button>
      </div>

      {msg && (
        <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 10, fontSize: 13, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.ok ? '✅' : '❌'} {msg.text}
        </div>
      )}
    </div>
  )
}
