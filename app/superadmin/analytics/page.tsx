export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import LiveVisitors from '@/components/LiveVisitors'
import { countryFlag } from '@/lib/geo'

const DAY = 86400000
const IST_OFFSET = 5.5 * 3600000 // IST = UTC+5:30 — bucket days in Indian time

function dayKey(d: Date) {
  return new Date(d.getTime() + IST_OFFSET).toISOString().slice(0, 10)
}

export default async function AnalyticsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let stats = { resources: 0, students: 0, admins: 0, downloads: 0, views: 0, queries: 0 }
  let topResources: any[] = []

  // Visitor analytics
  let vStats = { pageViews: 0, uniqueVisitors: 0, avgPerVisitor: 0 }
  let topPages: { path: string; views: number; visitors: number }[] = []
  let topCountries: { code: string; count: number }[] = []
  let dailyViews: { day: string; views: number; visitors: number }[] = []
  let recentVisits: any[] = []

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

    // ── Visitor analytics (last 30 days) ──
    const since30 = new Date(Date.now() - 30 * DAY).toISOString()
    const since14 = new Date(Date.now() - 14 * DAY).toISOString()

    let viewsRes = await service
      .from('page_views')
      .select('id, path, session_id, user_id, created_at, country, city, profiles(email, full_name, role)')
      .gte('created_at', since30)
      .order('created_at', { ascending: false })
      .limit(10000) as any
    // Fallback if geo columns don't exist yet (migration 025 not run)
    if (viewsRes.error && /country|city|column/i.test(viewsRes.error.message || '')) {
      viewsRes = await service
        .from('page_views')
        .select('id, path, session_id, user_id, created_at, profiles(email, full_name, role)')
        .gte('created_at', since30)
        .order('created_at', { ascending: false })
        .limit(10000) as any
    }
    const views = viewsRes.data

    // Exclude admin/super_admin activity from visitor stats
    const pv = (views || []).filter((v: any) =>
      v.profiles?.role !== 'admin' && v.profiles?.role !== 'super_admin'
    )
    vStats.pageViews = pv.length
    vStats.uniqueVisitors = new Set(pv.map((v: any) => v.session_id).filter(Boolean)).size
    vStats.avgPerVisitor = vStats.uniqueVisitors > 0
      ? +(vStats.pageViews / vStats.uniqueVisitors).toFixed(1) : 0

    // Top pages
    const pageMap = new Map<string, { views: number; sessions: Set<string> }>()
    for (const v of pv) {
      const e = pageMap.get(v.path) || { views: 0, sessions: new Set<string>() }
      e.views++
      if (v.session_id) e.sessions.add(v.session_id)
      pageMap.set(v.path, e)
    }
    topPages = [...pageMap.entries()]
      .map(([path, e]) => ({ path, views: e.views, visitors: e.sessions.size }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 12)

    // Top countries by page views
    const countryMap = new Map<string, number>()
    for (const v of pv) {
      if (v.country) countryMap.set(v.country, (countryMap.get(v.country) || 0) + 1)
    }
    topCountries = [...countryMap.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)

    // Daily views + unique visitors — last 14 days (bucketed in IST)
    const dayCounts = new Map<string, number>()
    const daySessions = new Map<string, Set<string>>()
    for (let i = 13; i >= 0; i--) {
      const k = dayKey(new Date(Date.now() - i * DAY))
      dayCounts.set(k, 0)
      daySessions.set(k, new Set())
    }
    const since14ms = new Date(since14).getTime()
    for (const v of pv) {
      const t = v.created_at ? new Date(v.created_at).getTime() : 0
      if (t >= since14ms) {
        const k = dayKey(new Date(v.created_at))
        dayCounts.set(k, (dayCounts.get(k) || 0) + 1)
        if (v.session_id) daySessions.get(k)?.add(v.session_id)
      }
    }
    dailyViews = [...dayCounts.entries()].map(([day, views]) => ({
      day, views, visitors: daySessions.get(day)?.size || 0,
    }))

    recentVisits = pv.slice(0, 20)
  } catch {}

  const cards = [
    { label: 'Total Resources', value: stats.resources, e: '📚', color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Students',        value: stats.students,  e: '👩‍🎓', color: '#10b981', bg: '#ecfdf5' },
    { label: 'Admins',          value: stats.admins,    e: '🛡️', color: '#8b5cf6', bg: '#f5f3ff' },
    { label: 'Downloads',       value: stats.downloads, e: '⬇️', color: '#f97316', bg: '#fff7ed' },
    { label: 'Resource Views',  value: stats.views,     e: '👁️', color: '#06b6d4', bg: '#ecfeff' },
    { label: 'Queries',         value: stats.queries,   e: '💬', color: '#ec4899', bg: '#fdf2f8' },
  ]

  const vCards = [
    { label: 'Page Views (30d)',   value: vStats.pageViews,      e: '👣', color: '#2563eb', bg: '#eff6ff' },
    { label: 'Unique Visitors',    value: vStats.uniqueVisitors, e: '🧑‍🤝‍🧑', color: '#059669', bg: '#ecfdf5' },
    { label: 'Avg Pages / Visitor',value: vStats.avgPerVisitor,  e: '📈', color: '#d97706', bg: '#fffbeb' },
  ]

  const maxDayViews = Math.max(1, ...dailyViews.map(d => d.views))
  const maxPageViews = Math.max(1, ...topPages.map(p => p.views))

  const th: React.CSSProperties = { textAlign: 'left', padding: '10px 14px', fontSize: 12, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', borderBottom: '1px solid #f1f5f9' }
  const td: React.CSSProperties = { padding: '10px 14px', fontSize: 13, color: '#334155', borderBottom: '1px solid #f8fafc' }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📊 Analytics</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Platform statistics & visitor tracking</p>
      </div>

      {/* Platform stats */}
      <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>Platform</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 16, marginBottom: 40 }}>
        {cards.map(c => (
          <div key={c.label} style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{c.e}</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: c.color }}>{c.value.toLocaleString()}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Live presence — who is on the site right now */}
      <LiveVisitors />

      {/* Visitor stats */}
      <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginBottom: 14 }}>👣 Visitors (last 30 days)</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: 16, marginBottom: 24 }}>
        {vCards.map(c => (
          <div key={c.label} style={{ background: '#fff', borderRadius: 14, padding: 20, border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{c.e}</div>
            <div style={{ fontSize: 28, fontWeight: 900, color: c.color }}>{c.value.toLocaleString()}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 20, marginBottom: 32 }}>
        {/* Daily page views */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: '20px 24px' }}>
          <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>Visitors &amp; page views — last 14 days</h3>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120 }}>
            {dailyViews.map(d => {
              const maxV = Math.max(1, ...dailyViews.map(x => x.visitors))
              return (
                <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }} title={`${d.day}: ${d.visitors} visitors · ${d.views} views`}>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>{d.views || ''}</div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 80 }}>
                    <div style={{ width: '45%', height: `${Math.max(3, (d.visitors / maxV) * 80)}px`, background: 'linear-gradient(180deg,#10b981,#059669)', borderRadius: '3px 3px 0 0' }} />
                    <div style={{ width: '45%', height: `${Math.max(3, (d.views / maxDayViews) * 80)}px`, background: 'linear-gradient(180deg,#3b82f6,#2563eb)', borderRadius: '3px 3px 0 0' }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 14, fontSize: 10, color: '#64748b', marginTop: 6 }}>
            <span>🟢 visitors</span><span>🔵 page views</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#94a3b8', marginTop: 6 }}>
            <span>{dailyViews[0]?.day.slice(5)}</span>
            <span>{dailyViews[dailyViews.length - 1]?.day.slice(5)}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', gap: 20, marginBottom: 32 }}>
        {/* Top pages */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>🔥 Top Pages</h3>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Page</th><th style={{ ...th, textAlign: 'right' }}>Views</th><th style={{ ...th, textAlign: 'right' }}>Visitors</th></tr></thead>
            <tbody>
              {topPages.map(p => (
                <tr key={p.path}>
                  <td style={td}>
                    <span style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.path}</span>
                    <div style={{ height: 4, background: '#f1f5f9', borderRadius: 4, marginTop: 6, width: '100%', maxWidth: 220 }}>
                      <div style={{ height: '100%', width: `${(p.views / maxPageViews) * 100}%`, background: '#3b82f6', borderRadius: 4 }} />
                    </div>
                  </td>
                  <td style={{ ...td, textAlign: 'right', fontWeight: 700 }}>{p.views.toLocaleString()}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{p.visitors}</td>
                </tr>
              ))}
              {topPages.length === 0 && <tr><td style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }} colSpan={3}>No page views recorded yet</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Top countries */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>🌍 Top Countries</h3>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {topCountries.map(c => (
                <tr key={c.code}>
                  <td style={td}>
                    <span style={{ fontSize: 18, marginRight: 8 }}>{countryFlag(c.code)}</span>
                    <span style={{ fontWeight: 700 }}>{c.code}</span>
                  </td>
                  <td style={{ ...td, textAlign: 'right' }}>
                    <span style={{ fontWeight: 700 }}>{c.count.toLocaleString()}</span>
                    <span style={{ color: '#94a3b8', fontSize: 12 }}> views</span>
                  </td>
                </tr>
              ))}
              {topCountries.length === 0 && <tr><td style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }}>No geo data yet</td></tr>}
            </tbody>
          </table>
        </div>

        {/* Recent visits */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0 }}>🕐 Recent Visits</h3>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr><th style={th}>Visitor</th><th style={th}>Page</th><th style={{ ...th, textAlign: 'right' }}>When</th></tr></thead>
            <tbody>
              {recentVisits.map((v: any) => (
                <tr key={v.id}>
                  <td style={td}>
                    <div style={{ fontWeight: 600 }}>
                      {v.profiles?.full_name || v.profiles?.email || <span style={{ color: '#94a3b8' }}>Guest</span>}
                    </div>
                    {(v.country || v.city) && (
                      <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}>
                        {countryFlag(v.country)} {[v.city, v.country].filter(Boolean).join(', ')}
                      </div>
                    )}
                  </td>
                  <td style={{ ...td, fontFamily: 'monospace', fontSize: 12 }}>{v.path}</td>
                  <td style={{ ...td, textAlign: 'right', fontSize: 12, color: '#94a3b8' }}>
                    {v.created_at ? new Date(v.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                  </td>
                </tr>
              ))}
              {recentVisits.length === 0 && <tr><td style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 30 }} colSpan={3}>No visits recorded yet</td></tr>}
            </tbody>
          </table>
        </div>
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
