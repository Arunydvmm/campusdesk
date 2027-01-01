'use client'
export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NewRequestPage() {
  const router = useRouter()
  const supabase = createClient()
  const [form, setForm] = useState({ course_id: '', semester_id: '', subject_name: '', resource_type: 'notes', description: '' })
  const [courses, setCourses] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.from('courses').select('id,name,code').eq('is_active', true).order('name')
      .then(({ data }) => setCourses(data || []))
  }, [])

  useEffect(() => {
    if (!form.course_id) { setSemesters([]); return }
    supabase.from('semesters').select('id,name,semester_number').eq('course_id', form.course_id).order('semester_number')
      .then(({ data }) => setSemesters(data || []))
  }, [form.course_id])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/content-requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Failed'); return }
      setSuccess(true)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 15, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  if (success) return (
    <div style={{ padding: '48px 24px', maxWidth: 500, margin: '0 auto', textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ background: '#f0fdf4', border: '1.5px solid #bbf7d0', borderRadius: 20, padding: 40 }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
        <h2 style={{ fontSize: 22, fontWeight: 900, color: '#166534', marginBottom: 8 }}>Request Submitted!</h2>
        <p style={{ color: '#16a34a', fontSize: 15, marginBottom: 24, lineHeight: 1.6 }}>
          Your content request has been received. You'll get an email confirmation and we'll notify you when the resource is available.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/student/requests" style={{ padding: '11px 22px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none' }}>View My Requests</Link>
          <button type="button" onClick={() => setSuccess(false)} style={{ padding: '11px 22px', background: '#f1f5f9', color: '#374151', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer' }}>Submit Another</button>
        </div>
      </div>
    </div>
  )

  return (
    <div style={{ padding: '32px 24px', maxWidth: 640, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/student" style={{ color: '#059669', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📥 Request Content</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Can't find what you need? Let us know and we'll add it.</p>
      </div>
      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      <form onSubmit={handleSubmit} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div>
            <label style={lbl}>Course</label>
            <select value={form.course_id} onChange={e => setForm({ ...form, course_id: e.target.value, semester_id: '' })} style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
              <option value="">Any course</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={lbl}>Semester</label>
            <select value={form.semester_id} onChange={e => setForm({ ...form, semester_id: e.target.value })} style={{ ...inp, cursor: 'pointer' }} disabled={loading || !form.course_id}>
              <option value="">Any semester</option>
              {semesters.map(s => <option key={s.id} value={s.id}>Sem {s.semester_number} — {s.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label style={lbl}>Subject / Topic Name *</label>
          <input value={form.subject_name} onChange={e => setForm({ ...form, subject_name: e.target.value })} required placeholder="e.g. Data Structures, Operating Systems" style={inp} disabled={loading} />
        </div>
        <div>
          <label style={lbl}>Resource Type *</label>
          <select value={form.resource_type} onChange={e => setForm({ ...form, resource_type: e.target.value })} style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
            <option value="notes">📝 Notes</option>
            <option value="pyqs">❓ Previous Year Questions</option>
            <option value="syllabus">📋 Syllabus</option>
            <option value="solved-papers">✅ Solved Papers</option>
            <option value="lab-manuals">🧪 Lab Manual</option>
            <option value="other">📖 Other</option>
          </select>
        </div>
        <div>
          <label style={lbl}>Additional Details</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={4} placeholder="Any specific details — exam year, unit number, topic, etc." style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
        </div>
        <button type="submit" disabled={loading || !form.subject_name} style={{ padding: '13px', background: (loading || !form.subject_name) ? '#94a3b8' : 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: (loading || !form.subject_name) ? 'not-allowed' : 'pointer' }}>
          {loading ? '⏳ Submitting…' : '📥 Submit Request'}
        </button>
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 9, padding: '12px 16px', fontSize: 13, color: '#1d4ed8' }}>
          ℹ️ You'll receive an email confirmation and we'll notify you when the resource is added.
        </div>
      </form>
    </div>
  )
}
