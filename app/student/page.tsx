export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function StudentDashboard() {
  const profile = await getUserProfile() as any

  if (!profile) {
    return (
      <div style={{ padding: 40, textAlign: 'center', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ color: '#0f172a' }}>Please sign in to access your dashboard</h2>
        <a href="/sign-in" style={{ display: 'inline-block', marginTop: 16, padding: '10px 24px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none' }}>Sign In</a>
      </div>
    )
  }

  let bookmarks: any[] = []
  let downloads: any[] = []
  let recentResources: any[] = []
  let queryCount = 0

  try {
    const service = createServiceClient()
    const [b, d, r, q] = await Promise.all([
      service.from('bookmarks').select('id, resources(id,title,resource_types(name))').eq('user_id', profile.id).limit(5),
      service.from('downloads').select('id, created_at, resources(id,title,resource_types(name))').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(5),
      service.from('resources').select('id,title,resource_types(name),subjects(name)').eq('is_published', true).order('created_at', { ascending: false }).limit(6),
      service.from('queries').select('id', { count: 'exact', head: true }).eq('student_id', profile.id),
    ]) as any[]
    bookmarks = b.data || []
    downloads = d.data || []
    recentResources = r.data || []
    queryCount = q.count || 0
  } catch {}

  const G = ['linear-gradient(135deg,#2563eb,#4f46e5)','linear-gradient(135deg,#059669,#0d9488)','linear-gradient(135deg,#7c3aed,#6d28d9)','linear-gradient(135deg,#f97316,#ef4444)']

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Welcome */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>
          👋 Welcome, {profile.full_name || profile.email?.split('@')[0] || 'Student'}!
        </h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Your academic resource hub</p>
      </div>

      {/* Quick stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 14, marginBottom: 36 }}>
        {[
          { label: 'Bookmarks',  value: bookmarks.length,  e: '🔖', color: '#3b82f6', href: '#bookmarks' },
          { label: 'Downloads',  value: downloads.length,  e: '⬇️', color: '#10b981', href: '#downloads' },
          { label: 'My Queries', value: queryCount,         e: '💬', color: '#8b5cf6', href: '/student/queries' },
        ].map(c => (
          <a key={c.label} href={c.href} style={{ background: '#fff', borderRadius: 14, padding: 18, border: '1.5px solid #f1f5f9', textDecoration: 'none', display: 'block' }}>
            <div style={{ fontSize: 24, marginBottom: 6 }}>{c.e}</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{c.label}</div>
          </a>
        ))}
      </div>

      {/* Quick access */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 24, marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>📚 Browse Resources</h2>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {[
            { label: '📝 Notes',    href: '/notes',    bg: 'linear-gradient(135deg,#2563eb,#4f46e5)' },
            { label: '❓ PYQs',     href: '/pyqs',     bg: 'linear-gradient(135deg,#f97316,#ef4444)' },
            { label: '📋 Syllabus', href: '/syllabus', bg: 'linear-gradient(135deg,#059669,#0d9488)' },
            { label: '💬 My Queries', href: '/student/queries', bg: 'linear-gradient(135deg,#7c3aed,#6d28d9)' },
          ].map(l => (
            <Link key={l.href} href={l.href} style={{ padding: '10px 20px', background: l.bg, color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              {l.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent resources */}
      {recentResources.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>🆕 Recently Added</h2>
            <Link href="/notes" style={{ color: '#6366f1', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>View All →</Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 0 }}>
            {recentResources.map((r, i) => (
              <Link key={r.id} href={'/resources/' + r.id} style={{ textDecoration: 'none', display: 'block', padding: '16px 20px', borderBottom: '1px solid #f8fafc', borderRight: i % 2 === 0 ? '1px solid #f8fafc' : 'none' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: G[i % G.length], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>📄</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{r.title}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{(r.subjects as any)?.name}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Bookmarks */}
      {bookmarks.length > 0 && (
        <div id="bookmarks" style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>🔖 My Bookmarks</h2>
          </div>
          {bookmarks.map((b, i) => (
            <Link key={b.id} href={'/resources/' + (b.resources as any)?.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 24px', borderBottom: i < bookmarks.length - 1 ? '1px solid #f1f5f9' : 'none', textDecoration: 'none', color: 'inherit' }}>
              <span style={{ fontSize: 20 }}>🔖</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>{(b.resources as any)?.title}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>{(b.resources as any)?.resource_types?.name}</div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
