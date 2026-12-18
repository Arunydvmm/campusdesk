export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function AnalyticsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let stats = { resources: 0, students: 0, admins: 0, downloads: 0, views: 0, queries: 0 }
  let topResources: any[] = []

  try {
    const service = createServiceClient()
    const [r, s, a, q] = await Promise.all([
      service.from('resources').select('*', { count: 'exact', head: true }),
      service.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student'),
      service.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'admin'),
      service.from('queries').select('*', { count: 'exact', head: true }),
    ]) as any[]
    stats.resources = r.count || 0
    stats.students  = s.count || 0
    stats.admins    = a.count || 0
    stats.queries   = q.count || 0

    const { data: dlData } = await service.from('resources')
      .select('download_count,view_count')
      .eq('is_published', true).eq('status', 'approved') as any
    stats.downloads = (dlData || []).reduce((acc: number, r: any) => acc + (r.download_count || 0), 0)
    stats.views     = (dlData || []).reduce((acc: number, r: any) => acc + (r.view_count || 0), 0)

    const { data: top } = await service
      .from('resources')
      .select('id, title, download_count, view_count, resource_types(name), subjects(name)')
      .eq('is_published', true).eq('status', 'approved')
      .order('download_count', { ascending: false })
      .limit(10) as any
    topResources = top || []
  } catch {}

  const cards = [
    { label: 'Total Resources', value: stats.resources, e: '📚', color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Students',        value: stats.students,  e: '👩‍🎓', color: '#10b981', bg: '#ecfdf5' },
    { label: 'Admins',          value: stats.admins,    e: '🛡️', color: '#8b5cf6', bg: '#f5f3ff' },
    { label: 'Downloads',       value: stats.downloads, e: '⬇️', color: '#f97316', bg: '#fff7ed' },
    { label: 'Views',           value: stats.views,     e: '👁️', color: '#06b6d4', bg: '#ecfeff' },
    { label: 'Queries',         value: stats.queries,   e: '💬', color: '#ec4899', bg: '#fdf2f8' },
  ]

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📊 Analytics</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Platform statistics</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 16, marginBottom: 40 }}>
        {cards.map(c => (
          <div key={c.label} style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{c.e}</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: c.color }}>{c.value.toLocaleString()}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {topResources.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>🏆 Top Resources by Downloads</h2>
          </div>
          {topResources.map((r, i) => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 24px', borderTop: i === 0 ? 'none' : '1px solid #f1f5f9' }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12, flexShrink: 0 }}>
                {i + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{r.title}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>{(r.subjects as any)?.name} · {(r.resource_types as any)?.name}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 800, color: '#3b82f6' }}>{(r.download_count || 0).toLocaleString()}</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>downloads</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
