export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'
import Link from 'next/link'

export default async function AdminDashboard() {
  let profile: any = null
  try { profile = await getUserProfile() } catch {}

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: 24 }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: 40, maxWidth: 400, width: '100%', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Admin Access Required</h1>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>You need to sign in with an Admin account to access this page.</p>
          <a href="/sign-in" style={{ display: 'inline-block', padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>
            Sign In
          </a>
        </div>
      </div>
    )
  }

  if (!profile.is_active) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: 24 }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: 40, maxWidth: 400, width: '100%', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⛔</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Account Deactivated</h1>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>Your account has been deactivated. Contact the Super Admin.</p>
          <a href="/sign-in" style={{ display: 'inline-block', padding: '12px 28px', background: '#f1f5f9', color: '#374151', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>
            Back to Sign In
          </a>
        </div>
      </div>
    )
  }

  let permissions: string[] = []
  try { permissions = await getAdminPermissions(profile.id) } catch {}

  let stats = { total: 0, pending: 0, approved: 0, rejected: 0 }
  let recentResources: any[] = []

  try {
    const supabase = createServiceClient()
    // ALWAYS filter by this admin's uploads — no admin sees another admin's content
    const myId = profile.id

    const [q, q2, q3, q4] = await Promise.all([
      supabase.from('resources').select('*', { count: 'exact', head: true }).eq('uploaded_by', myId),
      supabase.from('resources').select('*', { count: 'exact', head: true }).eq('uploaded_by', myId).eq('status', 'pending'),
      supabase.from('resources').select('*', { count: 'exact', head: true }).eq('uploaded_by', myId).eq('status', 'approved'),
      supabase.from('resources').select('*', { count: 'exact', head: true }).eq('uploaded_by', myId).eq('status', 'rejected'),
    ]) as any[]

    stats = {
      total:    q.count  || 0,
      pending:  q2.count || 0,
      approved: q3.count || 0,
      rejected: q4.count || 0,
    }

    const { data } = await supabase
      .from('resources')
      .select('id, title, status, created_at, subjects(name), resource_types(name)')
      .eq('uploaded_by', myId)
      .order('created_at', { ascending: false })
      .limit(8) as any
    recentResources = data || []
  } catch {}

  const statusStyle = (s: string) => ({
    padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
    background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#f1f5f9',
    color: s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#64748b',
  } as any)

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>
          🛡️ Welcome, {profile.full_name || 'Admin'}
        </h1>
        <p style={{ color: '#64748b', marginTop: 4, fontSize: 14 }}>
          {permissions.length} permission{permissions.length !== 1 ? 's' : ''} granted
          {profile.role === 'super_admin' && ' · Super Admin access'}
        </p>
      </div>

      {/* Permissions notice */}
      {permissions.length === 0 && profile.role !== 'super_admin' && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 12, padding: '16px 20px', marginBottom: 28, color: '#92400e', fontSize: 14 }}>
          ⚠️ <strong>No permissions assigned.</strong> Contact the Super Admin to get permissions assigned to your account.
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 16, marginBottom: 36 }}>
        {[
          { label: 'Total Uploads',  value: stats.total,    color: '#3b82f6', bg: '#eff6ff', emoji: '📚' },
          { label: 'Pending Review', value: stats.pending,  color: '#f59e0b', bg: '#fffbeb', emoji: '⏳' },
          { label: 'Approved',       value: stats.approved, color: '#10b981', bg: '#ecfdf5', emoji: '✅' },
          { label: 'Rejected',       value: stats.rejected, color: '#ef4444', bg: '#fef2f2', emoji: '❌' },
        ].map(c => (
          <div key={c.label} style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{c.emoji}</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
        {permissions.includes('upload_resources') || profile.role === 'super_admin' ? (
          <Link href="/admin/resources/upload" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
            ⬆️ Upload Resource
          </Link>
        ) : (
          <div style={{ padding: '10px 20px', background: '#f1f5f9', color: '#94a3b8', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'not-allowed' }}>
            ⬆️ Upload Resource (no permission)
          </div>
        )}
        <Link href="/admin/resources" style={{ padding: '10px 20px', background: '#fff', color: '#374151', borderRadius: 10, fontWeight: 600, fontSize: 14, textDecoration: 'none', border: '1.5px solid #e2e8f0' }}>
          📚 My Resources
        </Link>
        <Link href="/admin/content-status" style={{ padding: '10px 20px', background: '#fff', color: '#374151', borderRadius: 10, fontWeight: 600, fontSize: 14, textDecoration: 'none', border: '1.5px solid #e2e8f0' }}>
          📊 Content Status
        </Link>
      </div>

      {/* Permissions list */}
      {permissions.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: '20px 24px', marginBottom: 32, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>🔑 Your Permissions</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {permissions.map(p => (
              <span key={p} style={{ padding: '5px 12px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700 }}>
                {p.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent resources */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>📂 Recent Uploads</h2>
          <Link href="/admin/resources" style={{ fontSize: 13, color: '#6366f1', fontWeight: 700, textDecoration: 'none' }}>View All →</Link>
        </div>

        {recentResources.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
            <div style={{ fontWeight: 600 }}>No uploads yet</div>
            {(permissions.includes('upload_resources') || profile.role === 'super_admin') && (
              <Link href="/admin/resources/upload" style={{ display: 'inline-block', marginTop: 16, padding: '10px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                Upload First Resource
              </Link>
            )}
          </div>
        ) : (
          recentResources.map((r, i) => (
            <div key={r.id} style={{ padding: '16px 24px', borderBottom: i < recentResources.length - 1 ? '1px solid #f1f5f9' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{r.title}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                  {(r.subjects as any)?.name} · {(r.resource_types as any)?.name}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={statusStyle(r.status)}>{r.status}</span>
                {r.status === 'pending' && (
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>Waiting for approval</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
