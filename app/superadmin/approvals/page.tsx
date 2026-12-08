export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { formatDate } from '@/lib/datetime'

export default async function ApprovalsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let approvals: any[] = []
  try {
    const service = createServiceClient()

    // Get pending approvals from approvals table
    const { data: approvalsRaw } = await service
      .from('approvals')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false }) as any

    const rawList = approvalsRaw || []

    // Also check resources table directly for pending items not yet in approvals
    const { data: pendingResources } = await service
      .from('resources')
      .select('id, title, created_at, uploaded_by, subjects(name, code), resource_types(name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false }) as any

    const pendingList = pendingResources || []

    if (rawList.length > 0) {
      // Fetch related resources and submitters
      const resourceIds = rawList.map((a: any) => a.entity_id).filter(Boolean)
      const submitterIds = rawList.map((a: any) => a.requested_by).filter(Boolean)

      const [resourcesRes, submittersRes] = await Promise.all([
        resourceIds.length > 0
          ? service.from('resources').select('id, title, subjects(name), resource_types(name)').in('id', resourceIds)
          : Promise.resolve({ data: [] }),
        submitterIds.length > 0
          ? service.from('profiles').select('id, full_name, email').in('id', submitterIds)
          : Promise.resolve({ data: [] }),
      ]) as any[]

      const resourceMap = Object.fromEntries((resourcesRes.data || []).map((r: any) => [r.id, r]))
      const submitterMap = Object.fromEntries((submittersRes.data || []).map((p: any) => [p.id, p]))

      approvals = rawList.map((a: any) => ({
        ...a,
        resource:  resourceMap[a.entity_id] || null,
        submitter: submitterMap[a.requested_by] || null,
        // Use approval id for review link
        reviewId:  a.id,
      }))

      // Filter out ones where resource was not found and add unmatched pending resources
      const matchedResourceIds = new Set(approvals.map((a: any) => a.entity_id))
      const unmatched = pendingList.filter((r: any) => !matchedResourceIds.has(r.id))
      unmatched.forEach((r: any) => {
        approvals.push({
          id: r.id,
          entity_id: r.id,
          created_at: r.created_at,
          requested_by: r.uploaded_by,
          status: 'pending',
          resource: r,
          submitter: null,
          reviewId: r.id, // use resource id for review link when no approval record
        })
      })
    } else if (pendingList.length > 0) {
      // No approval records yet — show pending resources directly
      const uploaderIds = pendingList.map((r: any) => r.uploaded_by).filter(Boolean)
      const { data: uploaders } = uploaderIds.length > 0
        ? await service.from('profiles').select('id, full_name, email').in('id', uploaderIds) as any
        : { data: [] }
      const uploaderMap = Object.fromEntries((uploaders || []).map((p: any) => [p.id, p]))

      approvals = pendingList.map((r: any) => ({
        id: r.id,
        entity_id: r.id,
        created_at: r.created_at,
        status: 'pending',
        resource:  r,
        submitter: uploaderMap[r.uploaded_by] || null,
        reviewId:  r.id,
      }))
    }
  } catch (e: any) {
    console.error('Approvals fetch error:', e.message)
  }

  const statusBadge = (s: string) => ({
    padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
    background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : '#fee2e2',
    color: s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : '#dc2626',
  } as any)

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>✅ Approvals Queue</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>{approvals.length} pending review</p>
      </div>

      {approvals.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
          <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 18 }}>All caught up!</div>
          <div style={{ color: '#64748b', marginTop: 6 }}>No pending approvals</div>
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr', gap: 16, padding: '14px 20px', background: '#f8fafc', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as any, letterSpacing: '0.05em' }}>
            <span>Resource</span><span>Submitted By</span><span>Date</span><span>Action</span>
          </div>
          {approvals.map((a, i) => (
            <div key={a.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1fr 1fr', gap: 16, padding: '16px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{a.resource?.title || 'Unknown Resource'}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {a.resource?.subjects?.name} {a.resource?.subjects?.name && a.resource?.resource_types?.name ? '·' : ''} {a.resource?.resource_types?.name}
                </div>
              </div>
              <div style={{ fontSize: 13, color: '#475569' }}>
                {a.submitter?.full_name || a.submitter?.email || 'Unknown'}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                {formatDate(a.created_at)}
              </div>
              <div>
                <Link href={'/superadmin/approvals/' + a.reviewId} style={{ padding: '8px 16px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                  Review →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
