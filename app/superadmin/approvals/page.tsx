export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function ApprovalsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let approvals: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('approvals')
      .select('*, resources(id, title, subjects(name), resource_types(name)), profiles!approvals_requested_by_fkey(full_name, email)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false }) as any
    approvals = data || []
  } catch {}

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
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{(a.resources as any)?.title || 'Unknown'}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {(a.resources as any)?.subjects?.name} · {(a.resources as any)?.resource_types?.name}
                </div>
              </div>
              <div style={{ fontSize: 13, color: '#475569' }}>
                {(a.profiles as any)?.full_name || (a.profiles as any)?.email || 'Unknown'}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                {new Date(a.created_at).toLocaleDateString('en-IN')}
              </div>
              <div>
                <Link href={'/superadmin/approvals/' + a.id} style={{ padding: '8px 16px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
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
