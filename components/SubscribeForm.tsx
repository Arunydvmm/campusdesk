'use client'

import { useState } from 'react'

export default function SubscribeForm() {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [already, setAlready] = useState(false)
  const [error, setError] = useState('')

  const inp: any = { width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 12, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#0f172a', marginBottom: 6 }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true); setError('')
    const fd = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fd.get('email'), name: fd.get('sname') || undefined }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to subscribe'); return }
      if (json.already) { setAlready(true); return }
      setDone(true)
      ;(e.target as HTMLFormElement).reset()
    } catch (err: any) {
      setError(err.message || 'Failed to subscribe')
    } finally { setLoading(false) }
  }

  if (already) {
    return (
      <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 16, padding: '20px 24px', color: '#b45309', fontWeight: 700, fontSize: 15, textAlign: 'center' }}>
        ℹ️ This email is already subscribed — you&apos;re all set!
      </div>
    )
  }

  if (done) {
    return (
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 16, padding: '20px 24px', color: '#059669', fontWeight: 700, fontSize: 15, textAlign: 'center' }}>
        ✅ Subscribed! Check your inbox for a confirmation email.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 14 }}>
        <div>
          <label htmlFor="sub-name" style={lbl}>Your Name (optional)</label>
          <input id="sub-name" name="sname" placeholder="Full name" style={inp} disabled={loading} />
        </div>
        <div>
          <label htmlFor="sub-email" style={lbl}>Email *</label>
          <input id="sub-email" name="email" type="email" required placeholder="you@example.com" style={inp} disabled={loading} />
        </div>
      </div>
      <button type="submit" disabled={loading} style={{ padding: '14px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 12, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
        {loading ? 'Subscribing…' : '🔔 Subscribe for Updates'}
      </button>
      <p style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', margin: 0 }}>
        Get new uploads, notices &amp; important updates. Unsubscribe anytime.
      </p>
    </form>
  )
}
