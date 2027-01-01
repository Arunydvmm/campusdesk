export const dynamic = 'force-dynamic'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import ContentRequestsClient from './ContentRequestsClient'

export default async function ContentRequestsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') return <div style={{ padding: 40 }}><a href="/superadmin-login">Sign in →</a></div>

  const service = createServiceClient()
  let requests: any[] = []
  let admins: { id: string; name: string }[] = []
  try {
    const base = 'id, subject_name, resource_type, status, description, type, name, email, mobile, created_at, assigned_to, appealed_at, rejection_reason, courses(name,code), semesters(name,semester_number), profiles!content_requests_student_id_fkey(email,full_name), assignee:profiles!content_requests_assigned_to_fkey(full_name, email)'
    const baseOld = 'id, subject_name, resource_type, status, description, type, name, email, mobile, created_at, assigned_to, courses(name,code), semesters(name,semester_number), profiles!content_requests_student_id_fkey(email,full_name), assignee:profiles!content_requests_assigned_to_fkey(full_name, email)'
    let { data, error } = await service.from('content_requests')
      .select(base)
      .order('created_at', { ascending: false }) as any
    if (error) {
      const r2 = await service.from('content_requests').select(baseOld).order('created_at', { ascending: false }) as any
      data = r2.data
    }
    requests = data || []

    const { data: adminRows } = await service
      .from('profiles')
      .select('id, full_name, email')
      .eq('role', 'admin')
      .eq('is_active', true)
      .order('full_name') as any
    admins = (adminRows || []).map((a: any) => ({ id: a.id, name: a.full_name || a.email }))
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📋 Content Requests</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>{requests.length} total requests from students · assign to admins below</p>
      </div>
      <ContentRequestsClient requests={requests} admins={admins} />
    </div>
  )
}
