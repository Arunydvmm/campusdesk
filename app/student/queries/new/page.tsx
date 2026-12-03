'use client'
export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function NewQueryPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true); setError(''); setSuccess('')

    const fd = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/queries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title:       fd.get('title'),
          description: fd.get('description'),
          category:    fd.get('category'),
          priority:    fd.get('priority'),
          resource_id: fd.get('resource_id') || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to submit query'); return }
      setSuccess('✅ Query submitted! We will get back to you soon.')
      setTimeout(() => router.push('/student/queries'), 2000)
    } catch (err: any) {
      setError(err.message || 'Failed to submit')
    } finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 700, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/student/queries" style={{ color: '#059669', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← My Queries</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>💬 Submit a Query</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Ask a question or report an issue to our team</p>
      </div>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      {success && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#16a34a', fontSize: 14 }}>{success}</div>}

      <form onSubmit={handleSubmit} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <label style={lbl}>Title *</label>
          <input name="title" required placeholder="Brief description of your query" style={inp} disabled={loading} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={lbl}>Category *</label>
            <select name="category" required style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
              <option value="">Select…</option>
              <option value="general">General Inquiry</option>
              <option value="technical">Technical Support</option>
              <option value="content">Content Request</option>
              <option value="access">Access Issue</option>
            </select>
          </div>
          <div>
            <label style={lbl}>Priority *</label>
            <select name="priority" defaultValue="low" style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
              <option value="low">Low — General question</option>
              <option value="medium">Medium — Standard issue</option>
              <option value="high">High — Urgent issue</option>
            </select>
          </div>
        </div>

        <div>
          <label style={lbl}>Description *</label>
          <textarea name="description" required rows={6} placeholder="Provide detailed information about your query…" style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button type="submit" disabled={loading} style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? '⏳ Submitting…' : '💬 Submit Query'}
          </button>
          <button type="button" onClick={() => router.back()} style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}
