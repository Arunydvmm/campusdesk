export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatDateTime } from '@/lib/datetime'

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ admin?: string; category?: string }>
}) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  const { admin: adminFilter, category: categoryFilter } = await searchParams

  let logs: any[] = []
  try {
    const service = createServiceClient()
    let query = service
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500) as any

    if (adminFilter)    query = query.eq('admin_name', adminFilter)
    if (categoryFilter) query = query.eq('category', categoryFilter)

    const { data } = await query
    logs = data || []
  } catch {}

  // Distinct admins/categories for filter dropdowns (from the unfiltered recent set)
  let allLogs: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('activity_logs')
      .select('admin_name, category')
      .order('created_at', { ascending: false })
      .limit(1000) as any
    allLogs = data || []
  } catch {}

  const adminNames = [...new Set(allLogs.map((l: any) => l.admin_name).filter(Boolean))].sort()
  const categories = [...new Set(allLogs.map((l: any) => l.category).filter(Boolean))].sort()

  // Per-admin summary counts
  const perAdmin = allLogs.reduce((acc: Record<string, number>, l: any) => {
    const name = l.admin_name || 'System'
    acc[name] = (acc[name] || 0) + 1
    return acc
  }, {})

  const categoryColors: Record<string, string> = {
    login: '#3b82f6', resource: '#8b5cf6', content: '#10b981',
    permission: '#f59e0b', security: '#ef4444', system: '#64748b',
  }

  const selectStyle: React.CSSProperties = {
    padding: '9px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: 14,
    background: '#fff', color: '#0f172a', outline: 'none', cursor: 'pointer',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Super Admin Dashboard</Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 20px', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>📋 Admin Activity</h1>
            <p style={{ color: '#64748b', marginTop: 4 }}>{logs.length} records — read-only audit trail</p>
          </div>
        </div>

        {/* Filters */}
        <form method="GET" style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
          <select name="admin" defaultValue={adminFilter || ''} style={selectStyle}>
            <option value="">All admins</option>
            {adminNames.map(n => <option key={n} value={n}>{n} ({perAdmin[n]})</option>)}
          </select>
          <select name="category" defaultValue={categoryFilter || ''} style={selectStyle}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c} value={c} style={{ textTransform: 'capitalize' }}>{c}</option>)}
          </select>
          <button type="submit" style={{ padding: '9px 20px', borderRadius: 10, border: 'none', background: '#6366f1', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            Filter
          </button>
          {(adminFilter || categoryFilter) && (
            <Link href="/superadmin/activity" style={{ padding: '9px 16px', borderRadius: 10, border: '1.5px solid #e2e8f0', color: '#64748b', fontWeight: 600, fontSize: 14, textDecoration: 'none', background: '#fff' }}>
              Clear
            </Link>
          )}
        </form>

        {/* Per-admin summary chips */}
        {Object.keys(perAdmin).length > 1 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {Object.entries(perAdmin).sort((a, b) => b[1] - a[1]).map(([name, count]) => (
              <Link key={name} href={`/superadmin/activity?admin=${encodeURIComponent(name)}`}
                style={{
                  padding: '6px 14px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none',
                  background: adminFilter === name ? '#6366f1' : '#fff',
                  color: adminFilter === name ? '#fff' : '#475569',
                  border: `1.5px solid ${adminFilter === name ? '#6366f1' : '#e2e8f0'}`,
                }}>
                {name}: {count}
              </Link>
            ))}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {/* Header */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 1fr', gap: 16, padding: '14px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as any, letterSpacing: '0.05em' }}>
            <span>Action</span>
            <span>Admin</span>
            <span>Time</span>
            <span>Category</span>
          </div>

          {logs.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
              <div style={{ fontWeight: 600 }}>No activity logs yet</div>
              <div style={{ fontSize: 14, marginTop: 4 }}>Logs will appear here as admins perform actions</div>
            </div>
          )}

          {logs.map((log, i) => (
            <div key={log.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 1fr', gap: 16, padding: '14px 20px', borderBottom: i < logs.length - 1 ? '1px solid #f1f5f9' : 'none', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{log.action}</div>
                {log.resource_id && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>ID: {log.resource_id.slice(0, 8)}…</div>}
              </div>
              <div style={{ fontSize: 13, color: '#475569' }}>{log.admin_name || 'System'}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{formatDateTime(log.created_at)}</div>
              <div>
                <span style={{
                  padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
                  background: `${categoryColors[log.category] || '#64748b'}18`,
                  color: categoryColors[log.category] || '#64748b',
                  textTransform: 'capitalize' as any
                }}>
                  {log.category}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
