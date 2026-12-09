import Link from 'next/link'
import { codeToSlug, slugToCode } from '@/lib/course-slug'
import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestSemesterDetail } from '@/lib/manifest'
import SemesterContent from './SemesterContent'
import JsonLd from '@/components/JsonLd'
import type { Metadata } from 'next'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdesk-uak2.vercel.app'

export const revalidate = 60

export async function generateMetadata({ params }: { params: Promise<{ slug: string; number: string }> }): Promise<Metadata> {
  const { slug, number } = await params
  const courseName = slugToCode(slug)
  return {
    title: `${courseName} Semester ${number} — Study Materials`,
    description: `Download notes, PYQs, solved papers and syllabus for ${courseName} Semester ${number}. All subjects covered.`,
  }
}

export default async function SemesterPage({ params, searchParams }: { params: Promise<{ slug: string; number: string }>; searchParams: Promise<{ subject?: string }> }) {
  const { slug, number } = await params
  const { subject: subjectParam } = await searchParams
  const semNumber = parseInt(number, 10)

  let course: any = null
  let semester: any = null
  let subjects: any[] = []
  let resourcesByType: Record<string, any[]> = {}

  try {
    const supabase = createServiceClient()

    // Find course by slug (works for ANY course code, not just hardcoded ones)
    const { data: allCourses } = await supabase
      .from('courses')
      .select('id,name,code,duration_years,universities(name)')
      .eq('is_active', true) as any

    if (allCourses) {
      course = allCourses.find((c: any) => codeToSlug(c.code) === slug) || null
    }

    if (course) {

      // Get semester
      const { data: semData } = await supabase
        .from('semesters')
        .select('id,name,semester_number')
        .eq('course_id', course.id)
        .eq('semester_number', semNumber)
        .maybeSingle() as any

      if (semData) {
        semester = semData

        // Get subjects
        const { data: subData } = await supabase
          .from('subjects')
          .select('id,name,code')
          .eq('semester_id', semester.id)
          .eq('is_active', true)
          .order('name', { ascending: true })

        subjects = subData || []

        // Get resources with resource_type name and subject name
        const { data: resData } = await supabase
          .from('resources')
          .select('id,title,year,download_count,subject_id,resource_type_id,resource_types(name),subjects(name,code)')
          .eq('semester_id', semester.id)
          .eq('is_published', true)
          .eq('status', 'approved')
          .order('created_at', { ascending: false })

        // Only offer subjects that actually have ≥1 resource in the filter
        const usedSubjectIds = new Set<string>()
        const usedSubjectNames = new Set<string>()
        if (resData) {
          for (const r of resData as any[]) {
            const typeName = (r.resource_types as any)?.name || 'Other'
            if (!resourcesByType[typeName]) resourcesByType[typeName] = []
            resourcesByType[typeName].push({
              id: r.id,
              title: r.title,
              year: r.year,
              download_count: r.download_count,
              subject_name: (r.subjects as any)?.name || '',
              subject_code: (r.subjects as any)?.code || '',
              resource_type: typeName,
            })
            if (r.subject_id) usedSubjectIds.add(r.subject_id)
            const sn = (r.subjects as any)?.name
            if (sn) usedSubjectNames.add(sn)
          }
        }
        subjects = (subjects || []).filter((s: any) =>
          usedSubjectIds.has(s.id) || usedSubjectNames.has(s.name)
        )

        // Course-wide syllabus (uploaded without a specific semester) — show on every semester
        try {
          const { data: sylType } = await supabase
            .from('resource_types').select('id').eq('slug', 'syllabus').maybeSingle() as any
          if (sylType?.id) {
            const { data: courseSyl } = await supabase
              .from('resources')
              .select('id,title,year,download_count,subjects(name,code)')
              .eq('course_id', course.id)
              .is('semester_id', null)
              .eq('resource_type_id', sylType.id)
              .eq('is_published', true)
              .eq('status', 'approved') as any
            const existing = new Set((resourcesByType['Syllabus'] || []).map((r: any) => r.id))
            for (const r of courseSyl || []) {
              if (existing.has(r.id)) continue
              if (!resourcesByType['Syllabus']) resourcesByType['Syllabus'] = []
              resourcesByType['Syllabus'].push({
                id: r.id,
                title: r.title,
                year: r.year,
                download_count: r.download_count,
                subject_name: (r.subjects as any)?.name || 'Course Syllabus',
                subject_code: (r.subjects as any)?.code || '',
                resource_type: 'Syllabus',
              })
            }
          }
        } catch {}
      }
    }
  } catch {
    // fall through
  }

  // DB outage → resolve course, semester, subjects and resources from the manifest
  if (!course) {
    try {
      const m = await getManifest()
      const all = m?.taxonomy?.courses || []
      const c = all.find((x: any) => x.is_active !== false && codeToSlug(x.code) === slug) || null
      if (c) {
        course = {
          id: c.id, name: c.name, code: c.code, duration_years: c.duration_years,
          universities: (Array.isArray(c.universities) ? c.universities[0] : c.universities) || c.university || null,
        }
        const detail = manifestSemesterDetail(m, c.id, semNumber)
        semester = detail.semester
        subjects = detail.subjects
        resourcesByType = detail.resourcesByType
      }
    } catch {}
  }

  if (!course) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>🎓</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>Course Not Found</h1>
          <p style={{ color: '#64748b', marginBottom: 24 }}>Could not find course &quot;{slugToCode(slug)}&quot;.</p>
          <Link href="/courses" style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, textDecoration: 'none', fontWeight: 700 }}>
            ← Back to Courses
          </Link>
        </div>
      </div>
    )
  }

  if (!semester) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: 48 }}>
          <div style={{ fontSize: 64, marginBottom: 16 }}>📋</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', marginBottom: 12 }}>Semester Not Found</h1>
          <p style={{ color: '#64748b', marginBottom: 24 }}>Semester {semNumber} was not found for {course.name}.</p>
          <Link href={`/courses/${codeToSlug(course.code)}`} style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, textDecoration: 'none', fontWeight: 700 }}>
            ← Back to Semesters
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
          { '@type': 'ListItem', position: 2, name: 'Courses', item: `${BASE}/courses` },
          { '@type': 'ListItem', position: 3, name: course.name, item: `${BASE}/courses/${slug}` },
          { '@type': 'ListItem', position: 4, name: `Semester ${semNumber}`, item: `${BASE}/courses/${slug}/semester/${semNumber}` },
        ],
      }} />
      <SemesterContent
        course={course}
        semester={semester}
        subjects={subjects}
        resourcesByType={resourcesByType}
        slug={slug}
        initialSubject={subjectParam ? (subjects.find((s: any) => s.id === subjectParam)?.name || subjectParam) : undefined}
      />
    </>
  )
}
