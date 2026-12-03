export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import SubjectManager from './SubjectManager'

export default async function SubjectsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let subjects: any[] = []
  let courses: any[] = []
  let semesters: any[] = []

  try {
    const service = createServiceClient()
    const [subjectsRes, coursesRes, semestersRes] = await Promise.all([
      service.from('subjects').select('id, name, code, credits, is_active, description, university_id, course_id, semester_id, universities(id,name,short_name), courses(id,name,code), semesters(id,name,semester_number)').order('name'),
      service.from('courses').select('id, name, code, university_id').eq('is_active', true).order('name'),
      service.from('semesters').select('id, name, semester_number, course_id').eq('is_active', true).order('semester_number'),
    ]) as any[]
    subjects = subjectsRes.data || []
    courses = coursesRes.data || []
    semesters = semestersRes.data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📖 Subjects</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Manage subjects across all courses</p>
      </div>

      <SubjectManager subjects={subjects} courses={courses} semesters={semesters} />
    </div>
  )
}
