'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface ResourceType { id: string; name: string }
interface University { id: string; name: string; short_name?: string }

interface Props {
  resource: {
    id: string
    title: string
    description: string
    year: number | null
    tags: string[] | null
    resource_type_id: string
    subject_id: string | null
    semester_id: string | null
    course_id: string | null
    university_id: string | null
  }
  resourceTypes: ResourceType[]
  universities: University[]
}

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }
const sel: React.CSSProperties = { ...inp, cursor: 'pointer' }

export default function EditResourceForm({ resource, resourceTypes, universities }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [form, setForm] = useState({
    title: resource.title || '',
    description: resource.description || '',
    year: resource.year ? String(resource.year) : '',
    tags: resource.tags ? resource.tags.join(', ') : '',
    resource_type_id: resource.resource_type_id || '',
  })
  const [universityId, setUniversityId] = useState(resource.university_id || '')
  const [courseId, setCourseId]         = useState(resource.course_id || '')
  const [semesterId, setSemesterId]     = useState(resource.semester_id || '')
  const [subjectId, setSubjectId]       = useState(resource.subject_id || '')
  const [courses, setCourses]           = useState<any[]>([])
  const [semesters, setSemesters]       = useState<any[]>([])
  const [subjects, setSubjects]         = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  useEffect(() => {
    if (!universityId) { setCourses([]); return }
    supabase.from('courses').select('id,name,code').eq('university_id', universityId).eq('is_active', true).order('name')
      .then(({ data }) => setCourses(data || []))
  }, [universityId])

  useEffect(() => {
    if (!courseId) { setSemesters([]); return }
    supabase.from('semesters').select('id,name,semester_number').eq('course_id', courseId).eq('is_active', true).order('semester_number')
      .then(({ data }) => setSemesters(data || []))
  }, [courseId])

  // Subjects are course-level: load every subject across the course's semesters
  useEffect(() => {
    if (!courseId) { setSubjects([]); return }
    supabase.from('subjects')
      .select('id,name,code,semesters!inner(course_id,semester_number)')
      .eq('semesters.course_id', courseId)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => {
        const seen = new Set<string>()
        const list = (data || []).filter((s: any) => {
          if (seen.has(s.id)) return false
          seen.add(s.id)
          return true
        }).map((s: any) => ({ ...s, semester_number: s.semesters?.semester_number }))
        setSubjects(list)
      })
  }, [courseId])

  const effectiveSubjectId = subjectId === '__syllabus__' ? '' : subjectId

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) {
      setMsg({ text: 'Title is required.', ok: false }); return
    }
    setLoading(true); setMsg(null)
    try {
      const tagsArray = form.tags
        ? form.tags.split(',').map(t => t.trim()).filter(Boolean)
        : []

      const res = await fetch(`/api/admin/resources/${resource.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim() || null,
          year: form.year ? parseInt(form.year) : null,
          tags: tagsArray,
          resource_type_id: form.resource_type_id || null,
          subject_id: effectiveSubjectId || null,
          semester_id: semesterId || null,
          course_id: courseId || null,
          university_id: universityId || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setMsg({ text: json.error || 'Failed to update resource', ok: false }); return
      }
      setMsg({ text: '✅ Resource updated.', ok: true })
      setTimeout(() => router.push('/admin/resources'), 1500)
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {msg && (
        <div style={{ padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.text}
        </div>
      )}

      <div>
        <label style={lbl}>Title *</label>
        <input style={inp} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="Resource title" />
      </div>

      <div>
        <label style={lbl}>Description</label>
        <textarea style={{ ...inp, resize: 'vertical' }} rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
      </div>

      <div>
        <label style={lbl}>Resource Type</label>
        <select style={sel} value={form.resource_type_id} onChange={e => setForm(f => ({ ...f, resource_type_id: e.target.value }))}>
          <option value="">Select type…</option>
          {resourceTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <label style={lbl}>University</label>
          <select style={sel} value={universityId} onChange={e => { setUniversityId(e.target.value); setCourseId(''); setSemesterId(''); setSubjectId('') }}>
            <option value="">Any university</option>
            {universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl}>Course</label>
          <select style={sel} value={courseId} onChange={e => { setCourseId(e.target.value); setSemesterId(''); setSubjectId('') }} disabled={!universityId}>
            <option value="">Any course</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl}>Subject</label>
          <select style={sel} value={subjectId} onChange={e => setSubjectId(e.target.value)} disabled={!courseId}>
            <option value="">Any subject</option>
            <option value="__syllabus__">📋 Syllabus — full course</option>
            {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code}){s.semester_number ? ` — Sem ${s.semester_number}` : ''}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl}>Semester</label>
          <select style={sel} value={semesterId} onChange={e => setSemesterId(e.target.value)} disabled={!courseId}>
            <option value="">Any semester</option>
            {semesters.map(s => <option key={s.id} value={s.id}>Sem {s.semester_number} — {s.name}</option>)}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <label style={lbl}>Year</label>
          <input style={inp} type="number" min="2000" max="2099" value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))} placeholder="e.g. 2024" />
        </div>
        <div>
          <label style={lbl}>Tags (comma-separated)</label>
          <input style={inp} value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="e.g. exam, notes, 2024" />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, paddingTop: 4 }}>
        <button
          type="submit"
          disabled={loading}
          style={{ flex: 1, padding: '12px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
        >
          {loading ? '⏳ Saving…' : '💾 Save Changes'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/resources')}
          style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer' }}
        >
          Cancel
        </button>
      </div>

      <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>
        Edits to published resources apply immediately. To replace the file itself, use the Super Admin panel.
      </p>
    </form>
  )
}
