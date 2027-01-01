export const dynamic = 'force-dynamic'
import { createServiceClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import Link from 'next/link'

export default async function RequestsPage() {
  const session = await getSession()
  let requests: any[] = []
  if (session?.user?.id) {
    try {
      const service = createServiceClient()
      const { data } = await service.from('content_requests').select('id,subject_name,resource_type,status,created_at,description').eq('student_id', session.user.id).order('created_at', { ascending: false }) as any
      requests = data || []
    } catch {}
  }

  const statusBadge = (s: string) => ({ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: s === 'fulfilled' ? '#dcfce7' : s === 'in_progress' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#eff6ff', color: s === 'fulfilled' ? '#16a34a' : s === 'in_progress' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#3b82f6' } as any)

  return (
    <div style={{ padding: '32px 24px', maxWidth: 900, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/student" style={{ color: '#059669', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '20px 0 28px', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📥 My Content Requests</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>Track resources you've requested</p>
        </div>
        <Link href="/student/requests/new" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>+ New Request</Link>
      </div>
      {requests.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📥</div>
          <h3 style={{ color: '#0f172a', margin: '0 0 8px' }}>No requests yet</h3>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 20 }}>Can't find a resource? Request it and we'll add it for you.</p>
          <Link href="/student/requests/new" style={{ display: 'inline-block', padding: '11px 24px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none' }}>Submit First Request</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {requests.map(r => (
            <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '18px 22px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' as any }}>
              <div>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{r.subject_name}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                  {r.resource_type} · {new Date(r.created_at).toLocaleDateString('en-IN')}
                </div>
                {r.description && <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{r.description}</div>}
              </div>
              <span style={statusBadge(r.status)}>{r.status.replace('_', ' ')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
