export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import ContentRequestsClient from '@/app/superadmin/content-requests/ContentRequestsClient'

const TABS = [
  { key: 'mine',       label: 'Assigned to me' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'all',        label: 'All requests' },
] as const

export default async function AdminContentRequestsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ color: '#0f172a' }}>Admin access required</h2>
          <Link href="/admin-login" style={{ color: '#2563eb', fontWeight: 700 }}>Sign in →</Link>
        </div>
      </div>
    )
  }

  const { tab = 'mine' } = await searchParams
  const service = createServiceClient()

  const cols = 'id, subject_name, resource_type, status, description, type, name, email, mobile, created_at, assigned_to, appealed_at, rejection_reason, courses(name,code), semesters(name,semester_number), profiles!content_requests_student_id_fkey(email,full_name), assignee:profiles!content_requests_assigned_to_fkey(full_name, email)'
  const colsOld = 'id, subject_name, resource_type, status, description, type, name, email, mobile, created_at, assigned_to, courses(name,code), semesters(name,semester_number), profiles!content_requests_student_id_fkey(email,full_name), assignee:profiles!content_requests_assigned_to_fkey(full_name, email)'

  let qb = service.from('content_requests')
    .select(cols)
    .order('created_at', { ascending: false }) as any

  if (tab === 'mine') qb = qb.eq('assigned_to', profile.id)
  else if (tab === 'unassigned') qb = qb.is('assigned_to', null)

  let { data: requests, error: reqErr } = await qb
  if (reqErr) {
    let qb2 = service.from('content_requests')
      .select(colsOld)
      .order('created_at', { ascending: false }) as any
    if (tab === 'mine') qb2 = qb2.eq('assigned_to', profile.id)
    else if (tab === 'unassigned') qb2 = qb2.is('assigned_to', null)
    const r2 = await qb2
    requests = r2.data
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>📋 Content Requests</h1>
      <p style={{ color: '#64748b', marginTop: 4 }}>Update status, assign progress and email students — all tracked by super admin</p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, margin: '20px 0 24px' }}>
        {TABS.map(t => (
          <Link
            key={t.key}
            href={t.key === 'mine' ? '/admin/content-requests' : `/admin/content-requests?tab=${t.key}`}
            style={{
              padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none',
              background: tab === t.key ? '#2563eb' : '#fff',
              color: tab === t.key ? '#fff' : '#475569',
              border: `1.5px solid ${tab === t.key ? '#2563eb' : '#e2e8f0'}`,
            }}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <ContentRequestsClient requests={requests || []} />
    </div>
  )
}
