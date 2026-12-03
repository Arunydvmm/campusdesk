'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Props {
  universities: any[]
  resourceTypes: any[]
  academicYears?: any[] // kept for compatibility, not used
}

export function ResourceUploadForm({ universities, resourceTypes }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading]         = useState(false)
  const [error, setError]             = useState('')
  const [success, setSuccess]         = useState('')
  const [file, setFile]               = useState<File | null>(null)
  const [universityId, setUniversityId] = useState('')
  const [courseId, setCourseId]       = useState('')
  const [semesterId, setSemesterId]   = useState('')
  const [subjectId, setSubjectId]     = useState('')
  const [courses, setCourses]         = useState<any[]>([])
  const [semesters, setSemesters]     = useState<any[]>([])
  const [subjects, setSubjects]       = useState<any[]>([])

  useEffect(() => {
    if (!universityId) { setCourses([]); setCourseId(''); return }
    supabase.from('courses').select('id,name,code').eq('university_id', universityId).eq('is_active', true).order('name')
      .then(({ data }) => setCourses(data || []))
  }, [universityId])

  useEffect(() => {
    if (!courseId) { setSemesters([]); setSemesterId(''); return }
    supabase.from('semesters').select('id,name,semester_number').eq('course_id', courseId).eq('is_active', true).order('semester_number')
      .then(({ data }) => setSemesters(data || []))
  }, [courseId])

  useEffect(() => {
    if (!semesterId) { setSubjects([]); setSubjectId(''); return }
    supabase.from('subjects').select('id,name,code').eq('semester_id', semesterId).eq('is_active', true).order('name')
      .then(({ data }) => setSubjects(data || []))
  }, [semesterId])

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.type !== 'application/pdf') { setError('Only PDF files are allowed'); return }
    if (f.size > 50 * 1024 * 1024) { setError('File must be under 50MB'); return }
    setFile(f)
    setError('')
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!file) { setError('Please select a PDF file'); return }
    setLoading(true); setError(''); setSuccess('')

    const fd = new FormData(e.currentTarget)
    const title          = fd.get('title') as string
    const description    = fd.get('description') as string
    const resourceTypeId = fd.get('resourceTypeId') as string
    const year           = fd.get('year') as string
    const tags = (fd.get('tags') as string)?.split(',').map(t => t.trim()).filter(Boolean)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Insert resource
      const { data: resource, error: insertErr } = await supabase
        .from('resources')
        .insert({
          title,
          description: description || null,
          university_id: universityId || null,
          course_id: courseId || null,
          semester_id: semesterId || null,
          subject_id: subjectId || null,
          resource_type_id: resourceTypeId,
          year: year || null,
          tags: tags.length > 0 ? tags : null,
          file_url: `pending-${Date.now()}.pdf`,
          file_size: file.size,
          status: 'pending',
          uploaded_by: user.id,
          is_published: false,
        })
        .select()
        .single() as any

      if (insertErr) throw insertErr

      // Create approval request
      await supabase.from('approvals').insert({
        entity_type: 'resource',
        entity_id: resource.id,
        requested_by: user.id,
        status: 'pending',
        requested_at: new Date().toISOString(),
      }) as any

      setSuccess('✅ Resource submitted for approval!')
      setTimeout(() => router.push('/admin'), 2000)
    } catch (err: any) {
      setError(err.message || 'Failed to submit resource')
    } finally {
      setLoading(false)
    }
  }

  const inp: any = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const sel: any = { ...inp, cursor: 'pointer' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 640, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      {success && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', color: '#16a34a', fontSize: 14 }}>{success}</div>}

      <div>
        <label style={lbl}>Title *</label>
        <input name="title" required placeholder="e.g., Mathematics Unit 1 Notes" style={inp} disabled={loading} />
      </div>

      <div>
        <label style={lbl}>Description</label>
        <textarea name="description" rows={3} placeholder="Brief description..." style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
      </div>

      <div>
        <label style={lbl}>Resource Type *</label>
        <select name="resourceTypeId" required style={sel} disabled={loading}>
          <option value="">Select type…</option>
          {resourceTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>University</label>
        <select value={universityId} onChange={e => setUniversityId(e.target.value)} style={sel} disabled={loading}>
          <option value="">Select university…</option>
          {universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>Course</label>
        <select value={courseId} onChange={e => setCourseId(e.target.value)} style={sel} disabled={loading || !universityId}>
          <option value="">Select course…</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>Semester</label>
        <select value={semesterId} onChange={e => setSemesterId(e.target.value)} style={sel} disabled={loading || !courseId}>
          <option value="">Select semester…</option>
          {semesters.map(s => <option key={s.id} value={s.id}>Semester {s.semester_number} — {s.name}</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>Subject</label>
        <select value={subjectId} onChange={e => setSubjectId(e.target.value)} style={sel} disabled={loading || !semesterId}>
          <option value="">Select subject…</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>Year (e.g. 2024)</label>
        <input name="year" placeholder="2024" style={inp} disabled={loading} />
      </div>

      <div>
        <label style={lbl}>Tags (comma-separated)</label>
        <input name="tags" placeholder="exam, important, unit1" style={inp} disabled={loading} />
      </div>

      <div>
        <label style={lbl}>PDF File * (max 50MB)</label>
        <input type="file" accept=".pdf,application/pdf" onChange={handleFile} required disabled={loading}
          style={{ ...inp, padding: '8px', cursor: 'pointer' }} />
        {file && <div style={{ marginTop: 6, fontSize: 13, color: '#16a34a' }}>✅ {file.name} ({(file.size / 1024 / 1024).toFixed(1)}MB)</div>}
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <button type="submit" disabled={loading || !file} style={{
          flex: 1, padding: '12px 24px', background: loading ? '#94a3b8' : 'linear-gradient(135deg,#2563eb,#4f46e5)',
          color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10,
          cursor: (loading || !file) ? 'not-allowed' : 'pointer'
        }}>
          {loading ? '⏳ Submitting…' : '⬆️ Submit for Approval'}
        </button>
        <button type="button" onClick={() => router.back()} disabled={loading} style={{
          padding: '12px 20px', background: '#f1f5f9', color: '#374151',
          fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer'
        }}>
          Cancel
        </button>
      </div>

      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#166534' }}>
        ℹ️ Your resource will be reviewed by the Super Admin before being published.
      </div>
    </form>
  )
}
