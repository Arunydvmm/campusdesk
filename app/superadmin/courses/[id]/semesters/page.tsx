export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import SemesterManager from './SemesterManager'

export default async function CourseSemestersPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  const { id } = await params
  const service = createServiceClient()

  let course: any = null
  let semesters: any[] = []

  try {
    const [c, s] = await Promise.all([
      service.from('courses').select('id, name, code, duration_years, universities(name)').eq('id', id).single(),
      service.from('semesters').select('*').eq('course_id', id).order('semester_number'),
    ]) as any[]
    course = c.data
    semesters = s.data || []
  } catch {}

  if (!course) redirect('/superadmin/courses')

  return (
    <div style={{ padding: '32px 24px', maxWidth: 900, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin/courses" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>
        ← Back to Courses
      </Link>

      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>
          📋 {course.code} — Semesters
        </h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>
          {course.name} · {(course.universities as any)?.name || 'AKTU'} · {course.duration_years} Years
        </p>
        <p style={{ color: '#94a3b8', fontSize: 13, marginTop: 2 }}>
          Manage semesters for this course. Students select a semester to browse content.
        </p>
      </div>

      <SemesterManager courseId={id} courseDuration={course.duration_years} initialSemesters={semesters} />
    </div>
  )
}
