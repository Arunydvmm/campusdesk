export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import MaintenanceToggle from '@/components/MaintenanceToggle'

export default async function SuperAdminDashboard() {
  const profile = await getUserProfile() as any

  // Show login prompt instead of redirecting (redirecting causes loops)
  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', padding: 24 }}>
        <div style={{ background: '#fff', borderRadius: 20, padding: 40, maxWidth: 400, width: '100%', boxShadow: '0 4px 24px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', marginBottom: 8 }}>Super Admin Access Required</h1>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>You need to sign in with a Super Admin account to access this page.</p>
          <a href="/sign-in" style={{ display: 'inline-block', padding: '12px 28px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 15 }}>
            Sign In
          </a>
        </div>
      </div>
    )
  }

  const service = createServiceClient()

  let stats = { resources: 0, pending: 0, students: 0, admins: 0, queries: 0, downloads: 0, requests: 0 }

  try {
    const [r, p, s, a, q] = await Promise.all([
      service.from('resources').select('*', { count: 'exact', head: true }),
      service.from('approvals').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      service.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
      service.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'admin'),
      service.from('queries').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ]) as any[]
    stats.resources = r.count || 0
    stats.pending   = p.count || 0
    stats.students  = s.count || 0
    stats.admins    = a.count || 0
    stats.queries   = q.count || 0
  } catch {}

  // Separate try — content_requests may not exist/be granted yet
  try {
    const { count } = await service.from('content_requests').select('*', { count: 'exact', head: true }).eq('status', 'new') as any
    stats.requests = count || 0
  } catch {}

  try {
    const { data: dl } = await service.from('resources').select('download_count') as any
    stats.downloads = (dl || []).reduce((s: number, r: any) => s + (r.download_count || 0), 0)
  } catch {}

  let pendingItems: any[] = []
  try {
    const { data } = await service
      .from('resources')
      .select('id, title, status, created_at, subjects(name), resource_types(name), profiles!resources_uploaded_by_fkey(full_name, email)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5) as any
    pendingItems = data || []
  } catch {}

  const cards = [
    { label: 'Total Resources',    value: stats.resources, emoji: '📚', color: '#3b82f6', bg: '#eff6ff', href: '/superadmin/approvals' },
    { label: 'Pending Approvals',  value: stats.pending,   emoji: '⏳', color: '#f59e0b', bg: '#fffbeb', href: '/superadmin/approvals' },
    { label: 'Total Students',     value: stats.students,  emoji: '👩‍🎓', color: '#10b981', bg: '#ecfdf5', href: '/superadmin/analytics' },
    { label: 'Active Admins',      value: stats.admins,    emoji: '👮', color: '#8b5cf6', bg: '#f5f3ff', href: '/superadmin/admins' },
    { label: 'Open Queries',       value: stats.queries,   emoji: '💬', color: '#f97316', bg: '#fff7ed', href: '/superadmin/queries' },
    { label: 'New Requests',       value: stats.requests,  emoji: '📨', color: '#ec4899', bg: '#fdf2f8', href: '/superadmin/content-requests' },
    { label: 'Total Downloads',    value: stats.downloads, emoji: '⬇️', color: '#6366f1', bg: '#eef2ff', href: '/superadmin/analytics' },
  ]

  const navLinks = [
    { label: '👥 Manage Admins',      href: '/superadmin/admins',        desc: 'Create, edit, activate admins' },
    { label: '✅ Approvals Queue',     href: '/superadmin/approvals',     desc: 'Review pending submissions' },
    { label: '📊 Content Status',      href: '/superadmin/content-status', desc: 'What\'s live, pending & missing' },
    { label: '💬 Student Queries',     href: '/superadmin/queries',       desc: 'View and respond to queries' },
    { label: '📨 Requests & Reports',   href: '/superadmin/content-requests', desc: 'Content requests and issue reports' },
    { label: '📊 Analytics',           href: '/superadmin/analytics',     desc: 'Platform statistics' },
    { label: '📋 Activity Logs',       href: '/superadmin/activity',      desc: 'Full audit trail' },
    { label: '🔐 Login History',       href: '/superadmin/login-history', desc: 'Admin login events' },
    { label: '🏫 Universities',        href: '/superadmin/universities',  desc: 'Manage universities' },
    { label: '📖 Subjects',            href: '/superadmin/subjects',      desc: 'Manage subjects' },
    { label: '📝 CMS',                 href: '/superadmin/cms',           desc: 'Manage website content' },
    { label: '☁️ Storage',             href: '/superadmin/storage',       desc: 'Test Google Drive connection' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Top bar */}
      <div style={{ background: 'linear-gradient(135deg,#4c1d95,#7c3aed)', padding: '24px 32px', color: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', fontWeight: 600, marginBottom: 4 }}>👑 SUPER ADMIN DASHBOARD</div>
            <h1 style={{ fontSize: 26, fontWeight: 900, margin: 0 }}>Welcome, {profile.full_name || 'Super Admin'}</h1>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/superadmin/admins" style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.15)', color: '#fff', borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.3)' }}>
              + New Admin
            </Link>
            <Link href="/superadmin/approvals" style={{ padding: '10px 20px', background: '#fff', color: '#7c3aed', borderRadius: 10, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
              Review Approvals {stats.pending > 0 && `(${stats.pending})`}
            </Link>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Emergency maintenance toggle */}
        <MaintenanceToggle />

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 16, marginBottom: 40 }}>
          {cards.map(c => (
            <Link key={c.label} href={c.href} style={{ textDecoration: 'none' }}>
              <div style={{ background: '#fff', borderRadius: 16, padding: 20, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', transition: 'all 0.2s', cursor: 'pointer' }}>
                <div style={{ fontSize: 28, marginBottom: 10 }}>{c.emoji}</div>
                <div style={{ fontSize: 28, fontWeight: 900, color: c.color, lineHeight: 1 }}>{c.value}</div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 6, fontWeight: 500 }}>{c.label}</div>
              </div>
            </Link>
          ))}
        </div>

        {/* Two column layout */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 24, alignItems: 'start' }}>
          {/* Pending approvals */}
          <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>⏳ Pending Approvals</h2>
                <p style={{ color: '#64748b', fontSize: 13, marginTop: 2 }}>Resources waiting for review</p>
              </div>
              <Link href="/superadmin/approvals" style={{ padding: '8px 16px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>View All</Link>
            </div>

            {pendingItems.length === 0 ? (
              <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>✅</div>
                <div style={{ fontWeight: 600 }}>All caught up!</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>No pending approvals</div>
              </div>
            ) : (
              pendingItems.map((item, i) => (
                <div key={item.id} style={{ padding: '16px 24px', borderBottom: i < pendingItems.length - 1 ? '1px solid #f1f5f9' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{item.title}</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                      {(item.subjects as any)?.name} · {(item.resource_types as any)?.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                      by {(item.profiles as any)?.full_name || (item.profiles as any)?.email || 'Unknown'}
                    </div>
                  </div>
                  <Link href={`/superadmin/approvals/${item.id}`} style={{ padding: '8px 14px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' as any }}>
                    Review →
                  </Link>
                </div>
              ))
            )}
          </div>

          {/* Quick nav */}
          <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>🗂️ Quick Navigation</h2>
            </div>
            {navLinks.map((n, i) => (
              <Link key={n.href} href={n.href} style={{ display: 'block', padding: '14px 20px', borderBottom: i < navLinks.length - 1 ? '1px solid #f8fafc' : 'none', textDecoration: 'none', transition: 'background 0.15s' }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{n.label}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{n.desc}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
