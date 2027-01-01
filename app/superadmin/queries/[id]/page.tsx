export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import QueryActions from './QueryActions'
import AssignAdmin from './AssignAdmin'
import { formatDateTime } from '@/lib/datetime'

export default async function SuperAdminQueryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || (profile.role !== 'super_admin' && profile.role !== 'admin')) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ color: '#0f172a' }}>Admin access required</h2>
          <Link href="/admin-login" style={{ color: '#7c3aed', fontWeight: 700 }}>Sign in →</Link>
        </div>
      </div>
    )
  }

  const { id } = await params
  const service = createServiceClient()

  const { data: query } = await service
    .from('queries')
    .select(`
      *,
      user:profiles!queries_user_id_fkey(full_name, email),
      resource:resources(title)
    `)
    .eq('id', id)
    .single() as any

  if (!query) notFound()

  const { data: responses } = await service
    .from('query_responses')
    .select(`*, responder:profiles!query_responses_responder_id_fkey(full_name, email)`)
    .eq('query_id', id)
    .order('created_at', { ascending: true }) as any

  // Admins available for assignment (super admin only)
  let admins: { id: string; name: string }[] = []
  if (profile.role === 'super_admin') {
    const { data: adminRows } = await service
      .from('profiles')
      .select('id, full_name, email')
      .eq('role', 'admin')
      .eq('is_active', true)
      .order('full_name') as any
    admins = (adminRows || []).map((a: any) => ({ id: a.id, name: a.full_name || a.email }))
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        <Link href="/superadmin/queries" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← All Queries</Link>

        {/* Assignment (super admin only) */}
        {profile.role === 'super_admin' && (
          <AssignAdmin queryId={query.id} currentAssigneeId={query.assigned_to || null} admins={admins} />
        )}
        {query.assigned_to && profile.role !== 'super_admin' && (
          <div style={{ background: '#eef2ff', border: '1px solid #c7d2fe', borderRadius: 12, padding: '10px 16px', marginBottom: 20, fontSize: 13, color: '#4338ca', fontWeight: 600 }}>
            👤 Assigned to you
          </div>
        )}

        {/* Query card */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 28, marginTop: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, marginBottom: 12 }}>
            <span style={{ padding: '4px 12px', borderRadius: 999, background: '#eef2ff', color: '#6366f1', fontSize: 12, fontWeight: 700 }}>{query.status?.replace('_', ' ')}</span>
            <span style={{ padding: '4px 12px', borderRadius: 999, background: '#f1f5f9', color: '#475569', fontSize: 12, fontWeight: 700 }}>{query.priority} priority</span>
            {query.category && <span style={{ padding: '4px 12px', borderRadius: 999, background: '#f8fafc', color: '#64748b', fontSize: 12, fontWeight: 600 }}>{query.category}</span>}
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>{query.title}</h1>
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 20 }}>
            👤 {query.user?.full_name || query.user?.email || 'Unknown'} · {formatDateTime(query.created_at)}
            {query.resource?.title ? ` · 📄 ${query.resource.title}` : ''}
          </p>
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: '16px 20px', fontSize: 15, color: '#334155', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
            {query.description}
          </div>
        </div>

        {/* Responses */}
        <div style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 16 }}>Responses ({(responses || []).length})</h2>
          {(responses || []).length === 0 && (
            <div style={{ background: '#fff', borderRadius: 14, padding: 32, textAlign: 'center', color: '#94a3b8', border: '1px solid #e2e8f0' }}>
              No responses yet — reply below.
            </div>
          )}
          {(responses || []).map((r: any) => (
            <div key={r.id} style={{ background: '#fff', borderRadius: 14, padding: '18px 22px', marginBottom: 12, border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#7c3aed' }}>
                  {r.responder?.full_name || r.responder?.email || 'Admin'}
                </span>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{formatDateTime(r.created_at)}</span>
              </div>
              <p style={{ fontSize: 14, color: '#334155', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap' }}>{r.response}</p>
            </div>
          ))}
        </div>

        {/* Reply + status */}
        <QueryActions queryId={query.id} currentStatus={query.status} />
      </div>
    </div>
  )
}
