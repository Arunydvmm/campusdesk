'use client'

import { useState } from 'react'

const RESOURCE_TYPES = [
  { value: 'notes', label: '📝 Notes' },
  { value: 'pyqs', label: '❓ Previous Year Questions' },
  { value: 'syllabus', label: '📋 Syllabus' },
  { value: 'solved-papers', label: '✅ Solved Papers' },
  { value: 'study-material', label: '📚 Study Material' },
  { value: 'lab-manuals', label: '🧪 Lab Manual' },
  { value: 'other', label: '📖 Other' },
]

export default function ContentRequestForm({ defaultDetails, courses = [] }: { defaultDetails?: string; courses?: { id: string; name: string; code?: string }[] }) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const inp: any = { width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 12, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#0f172a', marginBottom: 6 }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true); setError('')
    const fd = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/content-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'request',
          name: fd.get('name'),
          email: fd.get('email'),
          mobile: fd.get('mobile') || null,
          course_id: fd.get('course_id') || null,
          resource_type: fd.get('resource_type') || 'other',
          details: fd.get('details'),
        }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed to submit'); return }
      setDone(true)
      ;(e.target as HTMLFormElement).reset()
    } catch (err: any) {
      setError(err.message || 'Failed to submit')
    } finally { setLoading(false) }
  }

  if (done) {
    return (
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 16, padding: '20px 24px', color: '#059669', fontWeight: 700, fontSize: 15, textAlign: 'center' }}>
        ✅ Request submitted! We will add the content soon.
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} {...({ toolname: 'request_study_resource', tooldescription: 'Request a study resource that is not yet on CampusDeskAKTU — provides name, email and details of the content needed' } as any)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: '12px 16px', color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14 }}>
        <div>
          <label htmlFor="cr-name" style={lbl}>Your Name *</label>
          <input id="cr-name" name="name" required placeholder="Full name" style={inp} disabled={loading} />
        </div>
        <div>
          <label htmlFor="cr-email" style={lbl}>Email *</label>
          <input id="cr-email" name="email" type="email" required placeholder="you@example.com" style={inp} disabled={loading} />
        </div>
        <div>
          <label htmlFor="cr-mobile" style={lbl}>Mobile (optional)</label>
          <input id="cr-mobile" name="mobile" type="tel" placeholder="+91 …" style={inp} disabled={loading} />
        </div>
        {courses.length > 0 && (
          <div>
            <label htmlFor="cr-course" style={lbl}>Course</label>
            <select id="cr-course" name="course_id" style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
              <option value="">— Select course —</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code ? `${c.code} — ` : ''}{c.name}</option>
              ))}
              <option value="other">Other / Not listed</option>
            </select>
          </div>
        )}
        <div>
          <label htmlFor="cr-type" style={lbl}>Content Type *</label>
          <select id="cr-type" name="resource_type" required style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
            <option value="">— Select type —</option>
            {RESOURCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>
      </div>
      <div style={{ marginTop: 8 }}>
        <label htmlFor="cr-details" style={lbl}>Subject / Topic & details *</label>
        <textarea id="cr-details" name="details" required rows={4} defaultValue={defaultDetails} placeholder="e.g. Database Management System — Unit 3 notes, or last year's PYQs with solutions…" style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
      </div>
      <button type="submit" disabled={loading} style={{ padding: '14px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 12, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
        {loading ? 'Submitting…' : (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            Submit Request
          </span>
        )}
      </button>
      <p style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', margin: 0 }}>
        No sign-up required. We only use your details to follow up on this request.
      </p>
    </form>
  )
}
