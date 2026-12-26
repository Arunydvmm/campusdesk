export const dynamic = 'force-dynamic'

import Link from 'next/link'
import type { Metadata } from 'next'
import { getPublishedNotices, getLatestResources, NOTICE_CATEGORIES } from '@/lib/notices'
import JsonLd from '@/components/JsonLd'

export const metadata: Metadata = {
  title: 'AKTU Notices, Exam Schedule, Results & Updates — CampusDeskAKTU',
  description: 'Latest AKTU official notices, exam date sheets, results, admit cards, scholarships and admission updates. Plus newly uploaded notes, PYQs and assignments.',
  alternates: { canonical: '/notices' },
  openGraph: {
    title: 'AKTU Notices & Updates — CampusDeskAKTU',
    description: 'Exam schedules, results, admit cards, scholarships and official AKTU announcements.',
    type: 'website',
  },
}

const card: React.CSSProperties = {
  background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9',
  padding: '20px 22px', textDecoration: 'none', color: 'inherit',
  transition: 'transform .15s, box-shadow .15s', display: 'block',
}

export default async function NoticesPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat = 'all' } = await searchParams
  const [notices, resources] = await Promise.all([
    getPublishedNotices(cat === 'all' ? undefined : cat, 60),
    getLatestResources(6),
  ])

  const catInfo = cat !== 'all' ? NOTICE_CATEGORIES[cat as keyof typeof NOTICE_CATEGORIES] : null

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'AKTU Notices & Updates',
        description: 'AKTU official notices, exam schedules, results, admit cards, scholarships and admission updates.',
        url: 'https://campusdeskaktu.online/notices',
      }} />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px 80px' }}>
        <div style={{ marginBottom: 28 }}>
          <Link href="/" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Back to Home</Link>
          <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: '12px 0 8px' }}>📢 AKTU Notices & Updates</h1>
          <p style={{ color: '#64748b', fontSize: 15, maxWidth: 640, margin: 0 }}>
            Official AKTU announcements, exam date sheets, results, admit cards, scholarships and admission updates — plus newly uploaded study materials.
          </p>
        </div>

        {/* Category tabs */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
          <Link href="/notices" style={{
            padding: '9px 18px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none',
            border: '1.5px solid', borderColor: cat === 'all' ? '#2563eb' : '#e2e8f0',
            background: cat === 'all' ? '#eff6ff' : '#fff', color: cat === 'all' ? '#2563eb' : '#64748b',
          }}>All Updates</Link>
          {Object.entries(NOTICE_CATEGORIES).map(([k, v]) => (
            <Link key={k} href={`/notices?cat=${k}`} style={{
              padding: '9px 18px', borderRadius: 999, fontSize: 13, fontWeight: 700, textDecoration: 'none',
              border: '1.5px solid', borderColor: cat === k ? v.color : '#e2e8f0',
              background: cat === k ? v.bg : '#fff', color: cat === k ? v.color : '#64748b',
            }}>{v.icon} {v.label}</Link>
          ))}
        </div>

        {/* Notices grid */}
        {notices.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '56px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 14 }}>📭</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>
              {catInfo ? `No ${catInfo.label.toLowerCase()} yet` : 'No notices published yet'}
            </h3>
            <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>Check back soon — new AKTU updates are posted regularly.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))', gap: 16, marginBottom: 48 }}>
            {notices.map((n: any) => {
              const c = NOTICE_CATEGORIES[n.category as NoticeCategoryType] || NOTICE_CATEGORIES.notice
              return (
                <Link key={n.id} href={`/notices/${n.slug}`} style={card}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                    <span style={{ fontSize: 22 }}>{c.icon}</span>
                    <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 999, background: c.bg, color: c.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{c.short}</span>
                    <span style={{ marginLeft: 'auto', fontSize: 11, color: '#94a3b8' }}>
                      {n.published_at ? new Date(n.published_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                    </span>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', lineHeight: 1.35, marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.title}</div>
                  {n.excerpt && <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.excerpt}</div>}
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 10 }}>👁 {n.views || 0} views · Read more →</div>
                </Link>
              )
            })}
          </div>
        )}

        {/* Latest resources — resources stay the priority */}
        {resources.length > 0 && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <h2 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', margin: 0 }}>📚 Latest Study Resources</h2>
              <Link href="/notes" style={{ color: '#2563eb', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>View all →</Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 14 }}>
              {resources.map((r: any) => (
                <Link key={r.id} href={`/resources/${r.id}`} style={{ ...card, padding: '16px 18px' }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.35, marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    {(r.resource_types as any)?.name || 'Resource'}{(r.subjects as any)?.name ? ` · ${(r.subjects as any).name}` : ''}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 6 }}>⬇ {r.download_count || 0} downloads</div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

type NoticeCategoryType = keyof typeof NOTICE_CATEGORIES
