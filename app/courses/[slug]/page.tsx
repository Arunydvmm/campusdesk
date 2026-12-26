import Link from 'next/link'
import { codeToSlug, slugToCode } from '@/lib/course-slug'
import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestCourseSemesters } from '@/lib/manifest'
import JsonLd from '@/components/JsonLd'
import type { Metadata } from 'next'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const courseName = slugToCode(slug)
  return {
    title: `${courseName} — Semesters & Study Materials`,
    description: `Browse all semesters for ${courseName}. Download notes, PYQs, solved papers and syllabus for every semester.`,
  }
}

const SEMESTER_COLORS = [
  'linear-gradient(135deg,#667eea,#764ba2)',
  'linear-gradient(135deg,#2563eb,#4f46e5)',
  'linear-gradient(135deg,#059669,#0d9488)',
  'linear-gradient(135deg,#f97316,#ef4444)',
  'linear-gradient(135deg,#ec4899,#f43f5e)',
  'linear-gradient(135deg,#7c3aed,#6d28d9)',
  'linear-gradient(135deg,#0ea5e9,#2563eb)',
  'linear-gradient(135deg,#f59e0b,#f97316)',
]

export default async function CourseSlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ type?: string }>
}) {
  const { slug } = await params
  const { type } = await searchParams
  const typeParam = type ? `?type=${type}` : ''

  let course: any = null
  let semesters: any[] = []

  try {
    const supabase = createServiceClient()

    // Find course by slug — fetch all and match by converting code to slug
    // This handles any course code, not just hardcoded ones
    const { data: allCourses } = await supabase
      .from('courses')
      .select('id,name,code,duration_years,universities(name)')
      .eq('is_active', true) as any

    if (allCourses) {
      course = allCourses.find((c: any) => codeToSlug(c.code) === slug) || null
    }

    if (course) {

      // Fetch semesters for this course — no is_active filter so newly created ones show up
      const { data: semData } = await supabase
        .from('semesters')
        .select('id,name,semester_number')
        .eq('course_id', course.id)
        .order('semester_number', { ascending: true })

      if (semData) {
        // For each semester, get subject count and resource count
        semesters = await Promise.all(
          semData.map(async (sem: any) => {
            try {
              const [scRes, rcRes] = await Promise.allSettled([
                supabase.from('subjects').select('id', { count: 'exact', head: true }).eq('semester_id', sem.id).eq('is_active', true),
                supabase.from('resources').select('id', { count: 'exact', head: true }).eq('semester_id', sem.id).eq('is_published', true),
              ])
              return {
                ...sem,
                subject_count:  scRes.status === 'fulfilled' ? (scRes.value.count || 0) : 0,
                resource_count: rcRes.status === 'fulfilled' ? (rcRes.value.count || 0) : 0,
              }
            } catch {
              return { ...sem, subject_count: 0, resource_count: 0 }
            }
          })
        )
      }
    }
  } catch {
    // fall through to show not found or empty
  }

  // DB outage → resolve course + semesters from the catalog manifest
  if (!course) {
    try {
      const m = await getManifest()
      const all = m?.taxonomy?.courses || []
      course = all.find((c: any) => c.is_active !== false && codeToSlug(c.code) === slug) || null
      if (course) {
        course = {
          id: course.id, name: course.name, code: course.code,
          duration_years: course.duration_years,
          universities: (Array.isArray(course.universities) ? course.universities[0] : course.universities) || course.university || null,
        }
        semesters = manifestCourseSemesters(m, course.id)
      }
    } catch {}
  }

  if (!course) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🎓</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>Course Not Found</h1>
          <p style={{ color: '#64748b', marginBottom: 24 }}>We could not find a course matching &quot;{slug}&quot;.</p>
          <Link href="/courses" style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, textDecoration: 'none', fontWeight: 700, fontSize: 15 }}>
            ← Back to Courses
          </Link>
        </div>
      </div>
    )
  }

  const uniName = course.universities ? (course.universities as any).name : 'Dr. A.P.J. Abdul Kalam Technical University'

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui, sans-serif' }}>
      <JsonLd data={[
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
            { '@type': 'ListItem', position: 2, name: 'Courses', item: `${BASE}/courses` },
            { '@type': 'ListItem', position: 3, name: course.name, item: `${BASE}/courses/${slug}` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'Course',
          'name': `${course.name} (${course.code})`,
          'description': `Free ${course.name} study materials for AKTU students — notes, previous year question papers (PYQs), syllabus, solved papers, lab manuals and assignments for all semesters. Hosted on CampusDeskAKTU.`,
          'url': `${BASE}/courses/${slug}`,
          'provider': {
            '@type': 'CollegeOrUniversity',
            'name': 'Dr. A.P.J. Abdul Kalam Technical University',
            'sameAs': 'https://aktu.ac.in',
          },
          'isAccessibleForFree': true,
          'inLanguage': 'en',
          ...(course.duration_years ? { 'timeToComplete': `P${course.duration_years}Y` } : {}),
        },
      ]} />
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

      {/* Header banner */}
      <div style={{ background: 'linear-gradient(135deg,#1e3a8a,#4338ca,#6d28d9)', padding: '56px 24px 48px', color: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          {/* Breadcrumb */}
          <div style={{ marginBottom: 20, fontSize: 14, color: 'rgba(255,255,255,0.7)' }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Home</Link>
            <span style={{ margin: '0 8px' }}>›</span>
            <Link href="/courses" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none' }}>Courses</Link>
            <span style={{ margin: '0 8px' }}>›</span>
            <span style={{ color: '#fff', fontWeight: 600 }}>{course.name}</span>
          </div>
          <h1 style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 900, margin: '0 0 12px', lineHeight: 1.1 }}>{course.name}</h1>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.75)', margin: '0 0 20px' }}>{uniName}</p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ padding: '5px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.15)', fontSize: 13, fontWeight: 600 }}>📚 {course.code}</span>
            <span style={{ padding: '5px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.15)', fontSize: 13, fontWeight: 600 }}>⏱ {course.duration_years} Years</span>
            <span style={{ padding: '5px 14px', borderRadius: 999, background: 'rgba(255,255,255,0.15)', fontSize: 13, fontWeight: 600 }}>📋 {semesters.length} Semesters</span>
          </div>
        </div>
      </div>

      {/* Semesters Grid */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 24px' }}>
        <h2 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Select a Semester</h2>
        <p style={{ fontSize: 15, color: '#64748b', marginBottom: 36 }}>Click a semester to view subjects and study materials.</p>

        {semesters.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 24px', background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>No Semesters Available Yet</h3>
            <p style={{ color: '#64748b', fontSize: 15, marginBottom: 20, maxWidth: 400, margin: '0 auto 20px' }}>
              Semesters for <strong>{course.name}</strong> haven&apos;t been set up yet.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' as any }}>
              <Link href="/courses" style={{ padding: '10px 20px', background: '#f1f5f9', color: '#374151', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                ← All Courses
              </Link>
              <Link href="/sign-in" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                Admin Login
              </Link>
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 20 }}>
            {semesters.map((sem: any, i: number) => (
              <Link
                key={sem.id}
                href={`/courses/${codeToSlug(course.code)}/semester/${sem.semester_number}${typeParam}`}
                style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
              >
                <div style={{ background: '#fff', borderRadius: 18, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', cursor: 'pointer' }}>
                  <div style={{ background: SEMESTER_COLORS[i % SEMESTER_COLORS.length], padding: '24px 20px', color: '#fff', textAlign: 'center' }}>
                    <div style={{ fontSize: 32, fontWeight: 900, marginBottom: 4 }}>Sem {sem.semester_number}</div>
                    <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>{sem.name || `Semester ${sem.semester_number}`}</div>
                  </div>
                  <div style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, marginBottom: 12 }}>
                      <span style={{ padding: '3px 9px', borderRadius: 999, background: '#fdf4ff', color: '#7c3aed', fontSize: 11, fontWeight: 700 }}>{sem.subject_count} Subjects</span>
                      <span style={{ padding: '3px 9px', borderRadius: 999, background: '#ecfdf5', color: '#059669', fontSize: 11, fontWeight: 700 }}>{sem.resource_count} Resources</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#4f46e5', fontWeight: 700 }}>
                      {type ? `View ${type.replace(/-/g, ' ')} →` : 'View Materials →'}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
