export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import AssignQueryInline from './AssignQueryInline'
import { formatDate } from '@/lib/datetime'

const STATUSES = ['all', 'pending', 'in_progress', 'resolved', 'closed'] as const
const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  pending:     { bg: '#fef3c7', fg: '#b45309', label: 'Pending' },
  in_progress: { bg: '#dbeafe', fg: '#1d4ed8', label: 'In Progress' },
  resolved:    { bg: '#dcfce7', fg: '#15803d', label: 'Resolved' },
  closed:      { bg: '#f1f5f9', fg: '#64748b', label: 'Closed' },
}
const PRIORITY_STYLE: Record<string, { bg: string; fg: string }> = {
  high:   { bg: '#fee2e2', fg: '#dc2626' },
  medium: { bg: '#fef3c7', fg: '#b45309' },
  low:    { bg: '#f1f5f9', fg: '#64748b' },
}

export default async function SuperAdminQueriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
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

  const { status = 'all' } = await searchParams
  const service = createServiceClient()

  // Active admins available for assignment
  const { data: adminRows } = await service
    .from('profiles')
    .select('id, full_name, email')
    .eq('role', 'admin')
    .eq('is_active', true)
    .order('full_name') as any
  const admins = (adminRows || []).map((a: any) => ({ id: a.id, name: a.full_name || a.email }))

  let queryBuilder = service
    .from('queries')
    .select(`
      id, title, description, category, priority, status, created_at, updated_at, assigned_to,
      user:profiles!queries_user_id_fkey(full_name, email),
      assignee:profiles!queries_assigned_to_fkey(full_name, email),
      resource:resources(title)
    `)
    .order('created_at', { ascending: false })
    .limit(200) as any

  if (status !== 'all') queryBuilder = queryBuilder.eq('status', status)

  let { data: queries, error: qErr } = await queryBuilder

  // Fallback for DBs without migration 028 (no assigned_to column)
  if (qErr) {
    let qb2 = service
      .from('queries')
      .select(`id, title, description, category, priority, status, created_at, updated_at, user:profiles!queries_user_id_fkey(full_name, email), resource:resources(title)`)
      .order('created_at', { ascending: false })
      .limit(200) as any
    if (status !== 'all') qb2 = qb2.eq('status', status)
    const r2 = await qb2
    queries = r2.data
  }
  const list = queries || []

  // Response counts per query
  const { data: respCounts } = await service
    .from('query_responses')
    .select('query_id') as any
  const countMap: Record<string, number> = {}
  for (const r of respCounts || []) countMap[r.query_id] = (countMap[r.query_id] || 0) + 1

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Super Admin Dashboard</Link>

        <div style={{ margin: '24px 0 24px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>💬 Student Queries</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{list.length} query{list.length !== 1 ? 'ies' : 'y'}{status !== 'all' ? ` · filtered: ${status.replace('_', ' ')}` : ''}</p>
        </div>

        {/* Status filter tabs */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, marginBottom: 24 }}>
          {STATUSES.map(s => (
            <Link
              key={s}
              href={s === 'all' ? '/superadmin/queries' : `/superadmin/queries?status=${s}`}
              style={{
                padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none',
                background: status === s ? '#7c3aed' : '#fff',
                color: status === s ? '#fff' : '#475569',
                border: `1.5px solid ${status === s ? '#7c3aed' : '#e2e8f0'}`,
              }}
            >
              {s === 'all' ? 'All' : STATUS_STYLE[s]?.label || s}
            </Link>
          ))}
        </div>

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {list.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>💬</div>
              <div style={{ fontWeight: 600 }}>No queries found</div>
            </div>
          )}

          {list.map((q: any, i: number) => {
            const st = STATUS_STYLE[q.status] || STATUS_STYLE.pending
            const pr = PRIORITY_STYLE[q.priority] || PRIORITY_STYLE.medium
            return (
              <div
                key={q.id}
                style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px', borderTop: i === 0 ? 'none' : '1px solid #f1f5f9' }}
              >
                <Link href={`/superadmin/queries/${q.id}`} style={{ flex: 1, minWidth: 0, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 3 }}>{q.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      👤 {q.user?.full_name || q.user?.email || 'Unknown student'}
                      {q.assignee && <span style={{ color: '#7c3aed', fontWeight: 600 }}> · 🛠 {q.assignee.full_name || q.assignee.email}</span>}
                      {q.resource?.title ? ` · 📄 ${q.resource.title}` : ''}
                      {q.category ? ` · ${q.category}` : ''}
                    </div>
                  </div>
                </Link>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  {admins.length > 0 && (
                    <AssignQueryInline queryId={q.id} currentAssigneeId={q.assigned_to || null} admins={admins} />
                  )}
                  {countMap[q.id] > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', background: '#eef2ff', padding: '3px 9px', borderRadius: 999 }}>
                      💬 {countMap[q.id]}
                    </span>
                  )}
                  <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: pr.bg, color: pr.fg }}>
                    {q.priority}
                  </span>
                  <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: st.bg, color: st.fg }}>
                    {st.label}
                  </span>
                  <span style={{ fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap' as any }}>
                    {formatDate(q.created_at)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
