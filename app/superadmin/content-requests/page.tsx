export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import ContentRequestsClient from './ContentRequestsClient'

export default async function ContentRequestsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ color: '#0f172a' }}>Super Admin access required</h2>
        <a href="/superadmin-login" style={{ color: '#7c3aed', fontWeight: 700, textDecoration: 'none' }}>Sign in →</a>
      </div>
    )
  }

  let requests: any[] = []
  let loadError = ''
  try {
    const service = createServiceClient()
    const { data, error } = await service
      .from('content_requests')
      .select('id, type, name, email, mobile, details, resource_id, status, created_at, updated_at')
      .order('created_at', { ascending: false }) as any
    if (error) loadError = error.message
    requests = data || []
  } catch (e: any) {
    loadError = e.message
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: '0 0 4px' }}>📨 Requests & Reports</h1>
      <p style={{ color: '#64748b', marginTop: 4, marginBottom: 24 }}>
        Content requests from the homepage and issue reports from resource pages
      </p>
      <ContentRequestsClient initialRequests={requests} loadError={loadError} />
    </div>
  )
}
