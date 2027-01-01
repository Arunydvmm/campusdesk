export const dynamic = 'force-dynamic'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import ContentRequestsClient from './ContentRequestsClient'

export default async function ContentRequestsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') return <div style={{ padding: 40 }}><a href="/superadmin-login">Sign in →</a></div>

  let requests: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service.from('content_requests')
      .select('id, subject_name, resource_type, status, description, type, name, email, mobile, created_at, courses(name,code), semesters(name,semester_number), profiles!content_requests_student_id_fkey(email,full_name)')
      .order('created_at', { ascending: false }) as any
    requests = data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ margin: '20px 0 28px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📋 Content Requests</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>{requests.length} total requests from students</p>
      </div>
      <ContentRequestsClient requests={requests} />
    </div>
  )
}
