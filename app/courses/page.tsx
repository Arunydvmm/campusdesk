import Link from 'next/link'
import { codeToSlug } from '@/lib/course-slug'
import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestCoursesWithCounts } from '@/lib/manifest'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Courses — AKTU Programmes',
  description: 'Browse all AKTU programmes. Select your course to access semester-wise study materials, notes, PYQs and syllabus.',
  keywords: ['AKTU courses', 'BCA', 'B.Tech CSE', 'B.Tech IT', 'MCA', 'AKTU programmes'],
}

const G = [
  'linear-gradient(135deg,#667eea,#764ba2)',
  'linear-gradient(135deg,#2563eb,#4f46e5)',
  'linear-gradient(135deg,#059669,#0d9488)',
  'linear-gradient(135deg,#f97316,#ef4444)',
]

const staticCourses = [
  { id: '1', code: 'BCA',        name: 'Bachelor of Computer Applications',     duration_years: 3, universities: null, resource_count: 0, subject_count: 0 },
  { id: '2', code: 'B.Tech CSE', name: 'B.Tech Computer Science & Engineering', duration_years: 4, universities: null, resource_count: 0, subject_count: 0 },
  { id: '3', code: 'B.Tech IT',  name: 'B.Tech Information Technology',          duration_years: 4, universities: null, resource_count: 0, subject_count: 0 },
  { id: '4', code: 'MCA',        name: 'Master of Computer Applications',        duration_years: 2, universities: null, resource_count: 0, subject_count: 0 },
]

async function getCourses() {
  try {
    const supabase = createServiceClient()
    const { data: courses, error } = await supabase
      .from('courses')
      .select('id,name,code,duration_years,universities(name)')
      .eq('is_active', true)
    if (error || !courses || courses.length === 0) {
      // DB unavailable → fall back to the catalog manifest
      const m = await getManifest()
      const fb = manifestCoursesWithCounts(m)
      return fb.length > 0 ? fb : staticCourses
    }

    const coursesWithCounts = await Promise.all(
      courses.map(async (c: any) => {
        try {
          const [rcRes, scRes] = await Promise.allSettled([
            supabase.from('resources').select('id', { count: 'exact', head: true }).eq('course_id', c.id).eq('is_published', true),
            supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('course_id', c.id).eq('is_active', true),
          ])
          return {
            ...c,
            resource_count: rcRes.status === 'fulfilled' ? (rcRes.value.count || 0) : 0,
            subject_count:  scRes.status === 'fulfilled' ? (scRes.value.count || 0) : 0,
          }
        } catch {
          return { ...c, resource_count: 0, subject_count: 0 }
        }
      })
    )
    return coursesWithCounts
  } catch {
    return staticCourses
  }
}

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const courses = await getCourses()
  const { type } = await searchParams
  const typeParam = type ? `?type=${type}` : ''
  const typeLabel = type ? ` for ${type.replace(/-/g, ' ')}` : ''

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
            <Link href="/sign-in" style={{ color: '#475569', textDecoration: 'none' }}>Sign In</Link>
          </div>
        </div>
      </nav>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5,#7c3aed)', padding: '56px 24px 48px', textAlign: 'center', color: '#fff' }}>
        <div style={{ maxWidth: 800, margin: '0 auto' }}>
          <div style={{ marginBottom: 20, fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.75)', textDecoration: 'none' }}>Home</Link>
            <span style={{ margin: '0 8px' }}>›</span>
            <span style={{ color: '#fff', fontWeight: 600 }}>Courses</span>
          </div>

          {/* Show what they're browsing for */}
          {type && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 16px', borderRadius: 999, background: 'rgba(255,255,255,0.15)', marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
              📚 Browsing: <span style={{ textTransform: 'capitalize' }}>{type.replace(/-/g, ' ')}</span>
            </div>
          )}

          <h1 style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 900, margin: '0 0 16px', lineHeight: 1.1 }}>
            {type ? `Step 1: Select Your Course` : 'All Courses'}
          </h1>
          <p style={{ fontSize: 18, color: 'rgba(255,255,255,0.8)', margin: 0 }}>
            {type
              ? `Choose your course to browse ${type.replace(/-/g, ' ')} by semester`
              : 'Choose your course to browse semesters, subjects and study materials.'
            }
          </p>

          {/* Steps indicator when coming from resource type */}
          {type && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 0, marginTop: 24 }}>
              {['1. Course', '2. Semester', '3. Content'].map((step, i) => (
                <div key={step} style={{ display: 'flex', alignItems: 'center' }}>
                  <div style={{ padding: '6px 16px', borderRadius: 999, background: i === 0 ? '#fff' : 'rgba(255,255,255,0.2)', color: i === 0 ? '#4f46e5' : '#fff', fontSize: 13, fontWeight: 700 }}>
                    {step}
                  </div>
                  {i < 2 && <div style={{ width: 24, height: 2, background: 'rgba(255,255,255,0.4)' }} />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Courses Grid */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 24 }}>
          {(courses as any[]).map((c: any, i: number) => (
            <Link
              key={c.id}
              href={`/courses/${codeToSlug(c.code)}${typeParam}`}
              style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
            >
              <div style={{ background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', transition: 'transform .25s,box-shadow .25s', cursor: 'pointer' }}>
                <div style={{ background: G[i % G.length], padding: '28px 24px 20px', color: '#fff' }}>
                  <div style={{ fontSize: 32, fontWeight: 900, marginBottom: 4 }}>{c.code}</div>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 1.4 }}>{c.name}</div>
                </div>
                <div style={{ padding: '20px 24px' }}>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 14 }}>
                    {c.universities ? (c.universities as any).name : 'Dr. A.P.J. Abdul Kalam Technical University'}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, marginBottom: 16 }}>
                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#eff6ff', color: '#3b82f6', fontSize: 11, fontWeight: 700 }}>{c.duration_years} Years</span>
                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 700 }}>{c.resource_count} Resources</span>
                    <span style={{ padding: '4px 10px', borderRadius: 999, background: '#fdf4ff', color: '#7c3aed', fontSize: 11, fontWeight: 700 }}>{c.subject_count} Subjects</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#4f46e5', fontWeight: 700 }}>
                    {type ? `Browse ${type.replace(/-/g, ' ')} →` : 'Browse Semesters →'}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
