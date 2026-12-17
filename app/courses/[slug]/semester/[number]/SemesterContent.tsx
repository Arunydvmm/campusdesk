'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Course {
  name: string
  code: string
  duration_years: number
  universities: { name: string } | null
}

interface Semester {
  semester_number: number
  name?: string
}

interface Resource {
  id: string
  title: string
  subject_name: string
  subject_code?: string
  year?: string | null
  download_count?: number | null
  resource_type: string
}

interface Props {
  course: Course
  semester: Semester
  subjects: Array<{ id: string; name: string; code?: string }>
  resourcesByType: Record<string, Resource[]>
  slug: string
  initialSubject?: string
}

export default function SemesterContent({ course, semester, subjects, resourcesByType, slug, initialSubject }: Props) {
  const router = useRouter()
  const typeKeys = Object.keys(resourcesByType)
  const defaultTab = typeKeys.includes('Notes') ? 'Notes' : (typeKeys[0] || '')
  const [activeTab, setActiveTab] = useState(defaultTab)
  const [subjectFilter, setSubjectFilter] = useState(initialSubject || 'all')
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < 768)
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const uniName = course.universities ? course.universities.name : 'Dr. A.P.J. Abdul Kalam Technical University'

  const currentResources = activeTab
    ? (resourcesByType[activeTab] || []).filter(r =>
        subjectFilter === 'all' || r.subject_name === subjectFilter
      )
    : []

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui, sans-serif' }}>
      {/* Nav */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(20px)', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', height: 64, gap: 24 }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🎓</div>
            <span style={{ fontSize: 20, fontWeight: 800, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>CampusDeskAKTU</span>
          </Link>
          <div style={{ display: 'flex', gap: 24, fontSize: 14, fontWeight: 500, marginLeft: 'auto' }}>
            <Link href="/" style={{ color: '#475569', textDecoration: 'none' }}>Home</Link>
            <Link href="/courses" style={{ color: '#4f46e5', fontWeight: 700, textDecoration: 'none' }}>Courses</Link>
            <Link href="/notes" style={{ color: '#475569', textDecoration: 'none' }}>Notes</Link>
            <Link href="/sign-in" style={{ color: '#475569', textDecoration: 'none' }}>Sign In</Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#1e3a8a,#4338ca,#6d28d9)', padding: '48px 24px 40px', color: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          {/* Breadcrumb */}
          <div style={{ marginBottom: 16, fontSize: 13, color: 'rgba(255,255,255,0.7)', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Home</Link>
            <span>›</span>
            <Link href="/courses" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Courses</Link>
            <span>›</span>
            <Link href={`/courses/${slug}`} style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>{course.code}</Link>
            <span>›</span>
            <span style={{ color: '#fff', fontWeight: 600 }}>Semester {semester.semester_number}</span>
          </div>
          <h1 style={{ fontSize: 'clamp(1.5rem,4vw,2.5rem)', fontWeight: 900, margin: '0 0 8px', lineHeight: 1.2 }}>
            {course.code} — Semester {semester.semester_number}
          </h1>
          <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.75)', margin: '0 0 16px' }}>{course.name} · {uniName}</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span style={{ padding: '4px 12px', borderRadius: 999, background: 'rgba(255,255,255,0.15)', fontSize: 12, fontWeight: 600 }}>{subjects.length} Subjects</span>
            <span style={{ padding: '4px 12px', borderRadius: 999, background: 'rgba(255,255,255,0.15)', fontSize: 12, fontWeight: 600 }}>{typeKeys.length} Resource Types</span>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Tab bar */}
        {typeKeys.length > 0 ? (
          <>
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', WebkitOverflowScrolling: 'touch' as any, marginBottom: 24, borderBottom: '2px solid #e2e8f0', paddingBottom: 0, flexWrap: isMobile ? 'nowrap' : 'wrap' as any }}>
              {typeKeys.map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: '10px 20px',
                    border: 'none',
                    borderRadius: '10px 10px 0 0',
                    cursor: 'pointer',
                    fontSize: isMobile ? 15 : 14,
                    fontWeight: 700,
                    background: activeTab === tab ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : '#f1f5f9',
                    color: activeTab === tab ? '#fff' : '#475569',
                    transition: 'all .2s',
                    marginBottom: -2,
                    borderBottom: activeTab === tab ? '2px solid transparent' : '2px solid transparent',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tab}
                  <span style={{ marginLeft: 6, padding: '2px 7px', borderRadius: 999, background: activeTab === tab ? 'rgba(255,255,255,0.2)' : '#e2e8f0', fontSize: 11, fontWeight: 700, color: activeTab === tab ? '#fff' : '#64748b' }}>
                    {resourcesByType[tab].length}
                  </span>
                </button>
              ))}
            </div>

            {/* Subject filter */}
            {subjects.length > 0 && (
              <div style={{ marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#475569' }}>Filter by subject:</span>
                <select
                  value={subjectFilter}
                  onChange={e => setSubjectFilter(e.target.value)}
                  style={{ padding: '8px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: 16, color: '#1e293b', background: '#fff', cursor: 'pointer', outline: 'none', width: isMobile ? '100%' : 'auto' }}
                >
                  <option value="all">All Subjects</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.name}>{s.name}{s.code ? ` (${s.code})` : ''}</option>
                  ))}
                </select>
                {subjectFilter !== 'all' && (
                  <button
                    onClick={() => setSubjectFilter('all')}
                    style={{ padding: '8px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: 13, color: '#64748b', background: '#fff', cursor: 'pointer' }}
                  >
                    Clear ✕
                  </button>
                )}
              </div>
            )}

            {/* Resource cards */}
            {currentResources.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 24px', background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9' }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
                <p style={{ color: '#64748b', fontSize: 16 }}>No {activeTab} available yet{subjectFilter !== 'all' ? ` for "${subjectFilter}"` : ''}.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill,minmax(300px,1fr))', gap: 18 }}>
                {currentResources.map(r => (
                  <div
                    key={r.id}
                    onClick={() => router.push(`/resources/${r.id}`)}
                    style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', cursor: 'pointer', transition: 'box-shadow .2s, transform .2s' }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 8px 24px rgba(37,99,235,0.12)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.05)'; e.currentTarget.style.transform = 'none' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 10, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>📄</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: isMobile ? 12 : 11, fontWeight: 700, color: '#4f46e5', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{r.resource_type}</div>
                        <div style={{ fontSize: isMobile ? 16 : 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.4, wordBreak: 'break-word' }}>{r.title}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
                      {r.subject_name && (
                        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#fdf4ff', color: '#7c3aed', fontSize: 11, fontWeight: 600 }}>
                          {r.subject_name}{r.subject_code ? ` · ${r.subject_code}` : ''}
                        </span>
                      )}
                      {r.year && (
                        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#eff6ff', color: '#3b82f6', fontSize: 11, fontWeight: 600 }}>{r.year}</span>
                      )}
                      {r.download_count != null && r.download_count > 0 && (
                        <span style={{ padding: '3px 8px', borderRadius: 999, background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 600 }}>⬇ {r.download_count}</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <Link
                        href={`/resources/${r.id}`}
                        onClick={e => e.stopPropagation()}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: isMobile ? '14px 18px' : '9px 18px', background: '#f1f5f9', color: '#334155', borderRadius: 10, textDecoration: 'none', fontSize: isMobile ? 15 : 13, fontWeight: 700, minHeight: 48 }}
                      >
                        👁 View
                      </Link>
                      <a
                        href={`/api/resources/${r.id}/download`}
                        onClick={e => e.stopPropagation()}
                        style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: isMobile ? '14px 18px' : '9px 18px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, textDecoration: 'none', fontSize: isMobile ? 15 : 13, fontWeight: 700, minHeight: 48 }}
                      >
                        ⬇ Download
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '64px 24px', background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 64, marginBottom: 16 }}>📚</div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>No Resources Yet</h2>
            <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>Resources for {course.code} Semester {semester.semester_number} are coming soon.</p>
            <Link href={`/courses/${slug}`} style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, textDecoration: 'none', fontWeight: 700, fontSize: 14 }}>
              ← Back to Semesters
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
