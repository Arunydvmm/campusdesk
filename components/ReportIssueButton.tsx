'use client'

import { useState } from 'react'

export default function ReportIssueButton({ resourceId, resourceTitle }: { resourceId: string; resourceTitle?: string }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const inp: any = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 5 }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true); setError('')
    const fd = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/content-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'report',
          name: fd.get('name'),
          email: fd.get('email'),
          mobile: fd.get('mobile') || null,
          details: fd.get('details'),
          resource_id: resourceId,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to submit'); return }
      setDone(true)
    } catch (err: any) {
      setError(err.message || 'Failed to submit')
    } finally { setLoading(false) }
  }

  if (done) {
    return (
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '14px 16px', fontSize: 14, color: '#16a34a', fontWeight: 600 }}>
        ✅ Report submitted! Our team will review it.
      </div>
    )
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{ width: '100%', padding: '10px 16px', borderRadius: 8, background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 13, border: '1.5px solid #e2e8f0', cursor: 'pointer' }}
      >
        🚩 Report Issue
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {resourceTitle && <div style={{ fontSize: 12, color: '#94a3b8' }}>Reporting: <strong style={{ color: '#64748b' }}>{resourceTitle}</strong></div>}
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '10px 12px', color: '#dc2626', fontSize: 13 }}>⚠️ {error}</div>}
      <div>
        <label style={lbl}>Your Name *</label>
        <input name="name" required placeholder="Full name" style={inp} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Email *</label>
        <input name="email" type="email" required placeholder="you@example.com" style={inp} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Mobile (optional)</label>
        <input name="mobile" type="tel" placeholder="+91 …" style={inp} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Describe the issue *</label>
        <textarea name="details" required rows={4} placeholder="What's wrong with this resource? (broken link, wrong content, etc.)" style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="submit" disabled={loading} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg,#dc2626,#ef4444)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 8, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
          {loading ? 'Submitting…' : 'Submit Report'}
        </button>
        <button type="button" onClick={() => setOpen(false)} style={{ padding: '10px 16px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 14, border: 'none', borderRadius: 8, cursor: 'pointer' }}>
          Cancel
        </button>
      </div>
    </form>
  )
}
