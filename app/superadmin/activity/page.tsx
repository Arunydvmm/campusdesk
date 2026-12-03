export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function ActivityPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  let logs: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200) as any
    logs = data || []
  } catch {}

  const categoryColors: Record<string, string> = {
    login: '#3b82f6', resource: '#8b5cf6', content: '#10b981',
    permission: '#f59e0b', security: '#ef4444', system: '#64748b',
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Super Admin Dashboard</Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 32px', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>📋 Activity Logs</h1>
            <p style={{ color: '#64748b', marginTop: 4 }}>{logs.length} records — read-only audit trail</p>
          </div>
        </div>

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
              <div style={{ fontSize: 13, color: '#64748b' }}>{new Date(log.created_at).toLocaleString()}</div>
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
