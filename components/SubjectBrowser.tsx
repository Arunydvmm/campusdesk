'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Subject {
  id: string
  name: string
  code: string
  semester_id: string
  resource_count: number
  semesters: {
    id: string
    semester_number: number
    course_id: string
    courses: { name: string; code: string } | null
  } | null
}

const sel: React.CSSProperties = {
  width: '100%', padding: '12px 16px', border: '1.5px solid #e2e8f0', borderRadius: 12,
  fontSize: 15, outline: 'none', background: '#fff', boxSizing: 'border-box',
}

export default function SubjectBrowser({ subjects }: { subjects: Subject[] }) {
  const [courseId, setCourseId] = useState('')
  const [semId, setSemId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [results, setResults] = useState<any[] | null>(null)
  const [loading, setLoading] = useState(false)

  const courses = [...new Map(subjects.map(s => [s.semesters?.course_id, {
    id: s.semesters?.course_id || '',
    code: s.semesters?.courses?.code || '',
    name: s.semesters?.courses?.name || 'Course',
  }])).values()].filter(c => c.id)

  // Semester options — labeled with course code, filtered by chosen course
  const semesters = [...new Map(
    subjects
      .filter(s => s.semesters?.id && (!courseId || s.semesters?.course_id === courseId))
      .map(s => [s.semesters!.id, {
        id: s.semesters!.id,
        label: `${s.semesters!.courses?.code || 'Course'} — Sem ${s.semesters!.semester_number}`,
      }])
  ).values()]

  // Subjects of the chosen semester only
  const semSubjects = semId
    ? subjects.filter(s => s.semesters?.id === semId)
    : []

  const selected = subjects.find(s => s.id === subjectId)

  useEffect(() => {
    if (!subjectId) { setResults(null); return }
    setLoading(true)
    fetch(`/api/subjects/${subjectId}/resources`)
      .then(r => r.json())
      .then(j => setResults(j.resources || []))
      .catch(() => setResults([]))
      .finally(() => setLoading(false))
  }, [subjectId])

  return (
    <div>
      {/* Cascading picker: Course → Semester → Subject */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 28 }}>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>1. Course</label>
          <select style={sel} value={courseId} onChange={e => { setCourseId(e.target.value); setSemId(''); setSubjectId(''); setResults(null) }}>
            <option value="">All courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>2. Semester</label>
          <select style={sel} value={semId} onChange={e => { setSemId(e.target.value); setSubjectId(''); setResults(null) }}>
            <option value="">Select semester…</option>
            {semesters.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </div>
        <div>
          <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>3. Subject</label>
          <select style={sel} value={subjectId} onChange={e => setSubjectId(e.target.value)} disabled={!semId}>
            <option value="">{semId ? 'Select subject…' : 'Pick a semester first'}</option>
            {semSubjects.map(s => (
              <option key={s.id} value={s.id}>{s.name} ({s.code}){s.resource_count ? ` — ${s.resource_count} files` : ''}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Results for selected subject */}
      {subjectId && selected && (
        <div style={{ marginBottom: 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', margin: 0 }}>
              📚 {selected.name} <span style={{ fontSize: 13, fontWeight: 600, color: '#64748b' }}>({selected.code})</span>
            </h2>
            <Link href={`/subjects/${selected.id}`} style={{ color: '#2563eb', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
              Open dedicated page →
            </Link>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>Loading resources…</div>
          ) : !results || results.length === 0 ? (
            <div style={{ background: '#fff', borderRadius: 14, padding: '40px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9', color: '#64748b', fontSize: 14 }}>
              No published resources for this subject yet — check back soon or request it from the homepage.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 14 }}>
              {results.map((r: any) => (
                <Link key={r.id} href={`/resources/${r.id}`} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '16px 18px', textDecoration: 'none', color: 'inherit', transition: 'transform .15s' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                    <span style={{ fontSize: 18 }}>{r.resource_types?.icon || '📄'}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: 999, textTransform: 'uppercase' }}>
                      {r.resource_types?.name || 'Resource'}
                    </span>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.35, marginBottom: 6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>⬇ {r.download_count || 0} downloads</div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
