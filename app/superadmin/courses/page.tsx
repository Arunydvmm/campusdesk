export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import CourseManager from './CourseManager'

export default async function CoursesPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let courses: any[] = []
  let universities: any[] = []

  try {
    const service = createServiceClient()
    const [coursesRes, universitiesRes] = await Promise.all([
      service.from('courses').select('id, name, short_name, code, duration_years, is_active, university_id, universities(id,name,short_name)').order('name'),
      service.from('universities').select('id, name, short_name').eq('is_active', true).order('name'),
    ]) as any[]
    courses = coursesRes.data || []
    universities = universitiesRes.data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📚 Courses</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Manage courses across all universities</p>
      </div>

      <CourseManager courses={courses} universities={universities} />
    </div>
  )
}
