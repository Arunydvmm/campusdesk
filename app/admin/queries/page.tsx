export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { formatDate } from '@/lib/datetime'

const TABS = [
  { key: 'mine',       label: 'Assigned to me' },
  { key: 'unassigned', label: 'Unassigned' },
  { key: 'all',        label: 'All queries' },
] as const

const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  pending:     { bg: '#fef3c7', fg: '#b45309', label: 'Pending' },
  open:        { bg: '#fef3c7', fg: '#b45309', label: 'Open' },
  in_progress: { bg: '#dbeafe', fg: '#1d4ed8', label: 'In Progress' },
  resolved:    { bg: '#dcfce7', fg: '#15803d', label: 'Resolved' },
  closed:      { bg: '#f1f5f9', fg: '#64748b', label: 'Closed' },
}
const PRIORITY_STYLE: Record<string, { bg: string; fg: string }> = {
  high:   { bg: '#fee2e2', fg: '#dc2626' },
  medium: { bg: '#fef3c7', fg: '#b45309' },
  low:    { bg: '#f1f5f9', fg: '#64748b' },
}

export default async function AdminQueriesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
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

  let qb = service
    .from('queries')
    .select(`
      id, title, category, priority, status, created_at, assigned_to,
      user:profiles!queries_user_id_fkey(full_name, email),
      resource:resources(title)
    `)
    .order('created_at', { ascending: false })
    .limit(200) as any

  if (tab === 'mine') qb = qb.eq('assigned_to', profile.id)
  else if (tab === 'unassigned') qb = qb.is('assigned_to', null)

  const { data: queries } = await qb
  const list = queries || []

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>💬 Student Queries</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>{list.length} quer{list.length === 1 ? 'y' : 'ies'} shown</p>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any, margin: '20px 0 24px' }}>
          {TABS.map(t => (
            <Link
              key={t.key}
              href={t.key === 'mine' ? '/admin/queries' : `/admin/queries?tab=${t.key}`}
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

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {list.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>💬</div>
              <div style={{ fontWeight: 600 }}>No queries here</div>
            </div>
          )}

          {list.map((q: any, i: number) => {
            const st = STATUS_STYLE[q.status] || STATUS_STYLE.pending
            const pr = PRIORITY_STYLE[q.priority] || PRIORITY_STYLE.medium
            const mine = q.assigned_to === profile.id
            return (
              <Link
                key={q.id}
                href={`/admin/queries/${q.id}`}
                style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '16px 24px', borderTop: i === 0 ? 'none' : '1px solid #f1f5f9', textDecoration: 'none' }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 3 }}>{q.title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    👤 {q.user?.full_name || q.user?.email || 'Unknown student'}
                    {q.resource?.title ? ` · 📄 ${q.resource.title}` : ''}
                    {q.category ? ` · ${q.category}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  {mine && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#1d4ed8', background: '#dbeafe', padding: '3px 9px', borderRadius: 999 }}>
                      Assigned to you
                    </span>
                  )}
                  {!q.assigned_to && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', background: '#f1f5f9', padding: '3px 9px', borderRadius: 999 }}>
                      Unassigned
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
              </Link>
            )
          })}
        </div>
      </div>
    </div>
  )
}
