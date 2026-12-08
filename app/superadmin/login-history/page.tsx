export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatDateTime } from '@/lib/datetime'

export default async function LoginHistoryPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  let history: any[] = []
  let loadError = ''
  try {
    const service = createServiceClient()
    const { data, error } = await service
      .from('login_history')
      .select('*')
      .order('logged_in_at', { ascending: false })
      .limit(200) as any
    if (error) loadError = error.message
    history = data || []
  } catch (e: any) {
    loadError = e?.message || 'Failed to load login history'
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#6366f1', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Super Admin Dashboard</Link>

        <div style={{ margin: '24px 0 32px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>🔐 Login History</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>{history.length} login events</p>
        </div>

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 1fr 1fr', gap: 12, padding: '14px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as any }}>
            <span>Email</span><span>Role</span><span>Time</span><span>Status</span><span>IP</span>
          </div>

          {loadError && (
            <div style={{ padding: '16px 20px', background: '#fef2f2', borderBottom: '1px solid #fecaca', color: '#dc2626', fontSize: 13 }}>
              <strong>Could not load login history:</strong> {loadError}
              {loadError.includes('login_history') || loadError.includes('does not exist') || loadError.includes('relation') ? (
                <div style={{ marginTop: 6, color: '#7f1d1d' }}>
                  The <code>login_history</code> table is missing. Run <code>supabase/migrations/015_login_history.sql</code> in the Supabase SQL Editor to create it.
                </div>
              ) : null}
            </div>
          )}

          {history.length === 0 && !loadError && (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🔐</div>
              <div style={{ fontWeight: 600 }}>No login history yet</div>
            </div>
          )}

          {history.map((h, i) => (
            <div key={h.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 1fr 1fr', gap: 12, padding: '14px 20px', borderBottom: i < history.length - 1 ? '1px solid #f1f5f9' : 'none', alignItems: 'center' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#0f172a' }}>{h.email || '—'}</div>
              <div>
                <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: h.role === 'super_admin' ? '#f5f3ff' : '#eff6ff', color: h.role === 'super_admin' ? '#7c3aed' : '#2563eb' }}>
                  {h.role || '—'}
                </span>
              </div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{formatDateTime(h.logged_in_at)}</div>
              <div>
                <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: h.success ? '#dcfce7' : '#fee2e2', color: h.success ? '#16a34a' : '#dc2626' }}>
                  {h.success ? '✓ Success' : '✗ Failed'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{h.ip_address || '—'}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
