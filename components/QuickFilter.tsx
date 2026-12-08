'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { codeToSlug } from '@/lib/course-slug'

interface Subject { id: string; name: string; code: string | null }
interface Semester { id: string; semester_number: number; name?: string; subjects: Subject[] }
interface Course { id: string; name: string; code: string; semesters: Semester[] }

const selStyle: any = {
  flex: 1, minWidth: 140, padding: '12px 14px', borderRadius: 10,
  border: '1.5px solid #e2e8f0', fontSize: 14, fontWeight: 600, color: '#1e293b',
  background: '#fff', cursor: 'pointer', outline: 'none', appearance: 'auto',
}

export default function QuickFilter() {
  const router = useRouter()
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState('')
  const [semId, setSemId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/taxonomy')
      .then(r => r.json())
      .then(d => setCourses(d.courses || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const course = courses.find(c => c.id === courseId)
  const semesters = course?.semesters || []
  const semester = semesters.find(s => s.id === semId)
  const subjects = semester?.subjects || []

  function go() {
    if (!course || !semester) return
    const params = subjectId ? `?subject=${subjectId}` : ''
    router.push(`/courses/${codeToSlug(course.code)}/semester/${semester.semester_number}${params}`)
  }

  if (loading || courses.length === 0) return null

  return (
    <div style={{
      maxWidth: 1000, margin: '0 auto', padding: '0 24px',
      marginTop: -34, position: 'relative', zIndex: 20,
    }}>
      <div style={{
        background: '#fff', borderRadius: 18, padding: '18px 20px',
        border: '1.5px solid #e0e7ff',
        boxShadow: '0 12px 40px rgba(37,99,235,0.12)',
        display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 14, color: '#4f46e5', whiteSpace: 'nowrap' }}>
          ⚡ Quick Jump
        </div>
        <select aria-label="Select course" value={courseId} onChange={e => { setCourseId(e.target.value); setSemId(''); setSubjectId('') }} style={selStyle}>
          <option value="">Select Course</option>
          {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
        </select>
        <span style={{ color: '#cbd5e1', fontWeight: 700 }}>→</span>
        <select aria-label="Select semester" value={semId} onChange={e => { setSemId(e.target.value); setSubjectId('') }} style={selStyle} disabled={!course}>
          <option value="">Select Semester</option>
          {semesters.map(s => <option key={s.id} value={s.id}>Semester {s.semester_number}{s.name ? ` — ${s.name}` : ''}</option>)}
        </select>
        <span style={{ color: '#cbd5e1', fontWeight: 700 }}>→</span>
        <select aria-label="Select subject" value={subjectId} onChange={e => setSubjectId(e.target.value)} style={selStyle} disabled={!semester}>
          <option value="">Select Subject</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ''}</option>)}
        </select>
        <button
          onClick={go}
          disabled={!semester}
          style={{
            padding: '12px 24px', border: 'none', borderRadius: 10, cursor: semester ? 'pointer' : 'not-allowed',
            background: semester ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : '#e2e8f0',
            color: semester ? '#fff' : '#94a3b8', fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap',
          }}
        >
          Go →
        </button>
      </div>
    </div>
  )
}
