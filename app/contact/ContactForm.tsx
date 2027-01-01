'use client'
import { useState } from 'react'

export default function ContactForm() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to send'); return }
      setSuccess(true)
      setForm({ name: '', email: '', subject: '', message: '' })
    } catch (err: any) {
      setError(err.message || 'Something went wrong')
    } finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  if (success) return (
    <div style={{ background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 16, padding: 40, textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
      <h3 style={{ fontSize: 20, fontWeight: 800, color: '#166534', marginBottom: 8 }}>Message Sent!</h3>
      <p style={{ color: '#16a34a', fontSize: 15, marginBottom: 20 }}>Thank you for reaching out. We will get back to you within 24 hours.</p>
      <button onClick={() => setSuccess(false)} style={{ padding: '10px 24px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
        Send Another Message
      </button>
    </div>
  )

  return (
    <div style={{ background: '#fff', borderRadius: 20, padding: 32, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 12px rgba(0,0,0,0.05)' }}>
      <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 24 }}>Send a Message</h2>
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 9, padding: '12px 16px', marginBottom: 16, color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <label style={lbl}>Your Name *</label>
            <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder="John Smith" style={inp} disabled={loading} />
          </div>
          <div>
            <label style={lbl}>Email Address *</label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required placeholder="you@example.com" style={inp} disabled={loading} />
          </div>
        </div>
        <div>
          <label style={lbl}>Subject *</label>
          <select value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
            <option value="">Select a subject…</option>
            <option value="Resource Request">📥 Resource Request</option>
            <option value="Report Issue">🐛 Report Issue / Bug</option>
            <option value="Content Error">❌ Content Error</option>
            <option value="General Inquiry">💬 General Inquiry</option>
            <option value="Technical Support">🔧 Technical Support</option>
            <option value="Other">📝 Other</option>
          </select>
        </div>
        <div>
          <label style={lbl}>Message *</label>
          <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required rows={5} placeholder="Describe your question or issue in detail..." style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
        </div>
        <button type="submit" disabled={loading} style={{ padding: '13px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
          {loading ? '⏳ Sending…' : '📨 Send Message'}
        </button>
      </form>
    </div>
  )
}
