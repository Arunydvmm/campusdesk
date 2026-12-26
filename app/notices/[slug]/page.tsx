export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getNoticeBySlug, getLatestResources, NOTICE_CATEGORIES } from '@/lib/notices'
import { sanitizeHtml } from '@/lib/sanitize'
import { createServiceClient } from '@/lib/supabase/server'
import JsonLd from '@/components/JsonLd'
import ShareButtons from '@/components/ShareButtons'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const n = await getNoticeBySlug(slug)
  if (!n) return { title: 'Notice Not Found — CampusDeskAKTU' }
  const desc = n.excerpt || `${n.title} — latest AKTU update on CampusDeskAKTU.`
  return {
    title: `${n.title} — CampusDeskAKTU`,
    description: desc.slice(0, 160),
    alternates: { canonical: `/notices/${n.slug}` },
    openGraph: {
      title: n.title,
      description: desc.slice(0, 200),
      type: 'article',
      publishedTime: n.published_at || undefined,
      url: `${BASE}/notices/${n.slug}`,
    },
  }
}

export default async function NoticeDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const notice = await getNoticeBySlug(slug)
  if (!notice) notFound()

  // Increment view count (fire and forget)
  try {
    const service: any = createServiceClient()
    service.from('notices').update({ views: (notice.views || 0) + 1 }).eq('id', notice.id).then(() => {})
  } catch {}

  const resources = await getLatestResources(4)
  const c = NOTICE_CATEGORIES[notice.category as keyof typeof NOTICE_CATEGORIES] || NOTICE_CATEGORIES.notice
  const html = sanitizeHtml(notice.content_html || '')

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'NewsArticle',
        headline: notice.title,
        description: (notice.excerpt || notice.title).slice(0, 300),
        datePublished: notice.published_at || notice.created_at,
        dateModified: notice.updated_at || notice.created_at,
        author: { '@type': 'Organization', name: 'CampusDeskAKTU' },
        publisher: { '@type': 'Organization', name: 'CampusDeskAKTU', url: BASE },
        mainEntityOfPage: `${BASE}/notices/${notice.slug}`,
      }} />

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '48px 24px 80px' }}>
        <Link href="/notices" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← All Notices & Updates</Link>

        <article style={{ background: '#fff', borderRadius: 20, border: '1.5px solid #f1f5f9', padding: '32px 36px', marginTop: 16, boxShadow: '0 2px 12px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 24 }}>{c.icon}</span>
            <span style={{ fontSize: 12, fontWeight: 800, padding: '4px 12px', borderRadius: 999, background: c.bg, color: c.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{c.label}</span>
            {notice.published_at && (
              <span style={{ fontSize: 13, color: '#94a3b8' }}>
                📅 {new Date(notice.published_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
              </span>
            )}
          </div>

          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#0f172a', lineHeight: 1.25, margin: '0 0 16px' }}>{notice.title}</h1>

          <div style={{ marginBottom: 24, paddingBottom: 20, borderBottom: '1px solid #f1f5f9' }}>
            <ShareButtons url={`/notices/${notice.slug}`} title={notice.title} text={notice.excerpt || notice.title} />
          </div>

          {/* Base typography for sanitized rich HTML — placed BEFORE the content
              so a notice's own embedded <style> (scoped under .notice-content)
              and inline styles override these defaults. */}
          <style>{`
            .notice-content{font-size:15px;line-height:1.75;color:#1e293b}
            .notice-content p{margin:0 0 12px}
            .notice-content h1{font-size:26px;margin:28px 0 12px;color:#0f172a;line-height:1.3}
            .notice-content h2{font-size:22px;margin:26px 0 10px;color:#0f172a;border-left:4px solid #2563eb;padding-left:12px;line-height:1.3}
            .notice-content h3{font-size:18px;margin:22px 0 8px;color:#1e293b;line-height:1.35}
            .notice-content h4{font-size:16px;margin:18px 0 8px;color:#334155}
            .notice-content strong{color:#0f172a}
            .notice-content a{color:#2563eb;text-decoration:none}
            .notice-content a:hover{text-decoration:underline}
            .notice-content ul,.notice-content ol{padding-left:22px;margin:0 0 12px}
            .notice-content li{margin-bottom:4px}
            .notice-content li::marker{color:#2563eb}
            .notice-content hr{border:none;border-top:1px solid #e2e8f0;margin:24px 0}
            .notice-content table{width:100%;border-collapse:collapse;margin:18px 0;font-size:14px}
            .notice-content th,.notice-content td{padding:10px 12px;border:1px solid #e2e8f0;text-align:left;vertical-align:top}
            .notice-content th{background:#f8fafc;font-weight:700}
            .notice-content tr:nth-child(even) td{background:#fafbfc}
            .notice-content img{max-width:100%;height:auto;border-radius:10px}
            .notice-content figure{margin:16px 0}
            .notice-content figcaption{font-size:13px;color:#64748b;text-align:center;margin-top:8px}
            .notice-content blockquote{border-left:4px solid #c7d2fe;background:#eff6ff;padding:12px 18px;border-radius:0 10px 10px 0;margin:16px 0;color:#334155}
            .notice-content code{background:#f1f5f9;padding:2px 7px;border-radius:6px;font-size:13px}
            .notice-content pre{background:#0f172a;color:#e2e8f0;padding:16px;border-radius:12px;overflow-x:auto;font-size:13px}
            .notice-content small{font-size:13px;color:#64748b}
            .notice-content details{border:1.5px solid #e2e8f0;border-radius:12px;margin:14px 0;background:#fff;overflow:hidden}
            .notice-content summary{cursor:pointer;padding:12px 16px;font-weight:700;color:#1e293b;font-size:15px;list-style:none;display:flex;align-items:center;gap:8px}
            .notice-content summary::-webkit-details-marker{display:none}
            .notice-content summary::before{content:'▸';color:#2563eb;font-size:13px;transition:transform .15s;flex-shrink:0}
            .notice-content details[open]>summary::before{transform:rotate(90deg)}
            .notice-content nav{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}
            .notice-content nav a{display:inline-block;padding:8px 14px;border-radius:999px;background:#eff6ff;color:#2563eb;font-weight:600;font-size:13px;border:1px solid #dbeafe}
            .notice-content nav a:hover{background:#dbeafe;text-decoration:none}
          `}</style>

          {/* Sanitized rich HTML content — tables, colors, charts */}
          <div
            className="notice-content"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </article>

        {/* Resources below — study materials stay the priority */}
        {resources.length > 0 && (
          <div style={{ marginTop: 40 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <h2 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', margin: 0 }}>📚 Related Study Resources</h2>
              <Link href="/notes" style={{ color: '#2563eb', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>All notes →</Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 14 }}>
              {resources.map((r: any) => (
                <Link key={r.id} href={`/resources/${r.id}`} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '16px 18px', textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.35, marginBottom: 8, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{(r.resource_types as any)?.name || 'Resource'}{(r.subjects as any)?.name ? ` · ${(r.subjects as any).name}` : ''}</div>
                </Link>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 32, textAlign: 'center' }}>
          <Link href="/notices" style={{ display: 'inline-block', padding: '12px 28px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 14, borderRadius: 12, textDecoration: 'none' }}>
            ← Back to all updates
          </Link>
        </div>
      </div>
    </div>
  )
}
