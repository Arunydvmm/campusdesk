export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import SuperAdminResourcesClient from './SuperAdminResourcesClient'

export default async function SuperAdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string }>
}) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in →</a></div>
  }

  const { status: statusFilter, search } = await searchParams

  let resources: any[] = []
  let counts = { all: 0, pending: 0, approved: 0, rejected: 0 }

  try {
    const service = createServiceClient()
    const fullSelect = 'id, title, description, year, tags, status, is_published, created_at, file_url, storage_backend, file_size, uploaded_by, subject_id, semester_id, course_id, university_id, resource_type_id, course:courses(name,code), semester:semesters(name,semester_number), subject:subjects(name,code), resource_types(name), profiles!resources_uploaded_by_fkey(full_name, email)'
    const { data, error } = await service
      .from('resources')
      .select(fullSelect)
      .order('created_at', { ascending: false }) as any

    let all = data || []
    if (error || all.length === 0) {
      // Fallback: a missing column/relationship in the embed select must not blank the page
      console.error('[superadmin/resources] full select failed, retrying plain:', error?.message)
      const { data: plain } = await service
        .from('resources')
        .select('id, title, description, year, tags, status, is_published, created_at, file_url, file_size, uploaded_by, subject_id, semester_id, course_id, university_id, resource_type_id')
        .order('created_at', { ascending: false }) as any
      all = plain || []
    }
    counts.all      = all.length
    counts.pending  = all.filter((r: any) => r.status === 'pending').length
    counts.approved = all.filter((r: any) => r.status === 'approved').length
    counts.rejected = all.filter((r: any) => r.status === 'rejected').length
    resources = all
  } catch {}

  // Academic structure for semester-wise subject filter
  let courses: any[] = []
  let semesters: any[] = []
  let subjects: any[] = []
  try {
    const service = createServiceClient()
    const [{ data: cData }, { data: sData }, { data: subData }] = await Promise.all([
      service.from('courses').select('id,name,code').eq('is_active', true).order('name') as any,
      service.from('semesters').select('id,name,semester_number,course_id').order('semester_number') as any,
      service.from('subjects').select('id,name,code,semester_id').eq('is_active', true).order('name') as any,
    ])
    courses = cData || []
    semesters = sData || []
    subjects = subData || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1200, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📚 All Resources</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Manage all uploaded resources across all admins</p>
      </div>

      <SuperAdminResourcesClient
        resources={resources}
        counts={counts}
        initialStatus={statusFilter || 'all'}
        courses={courses}
        semesters={semesters}
        subjects={subjects}
      />
    </div>
  )
}
