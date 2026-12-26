export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestSearch, manifestToRow } from '@/lib/manifest'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Search — CampusDeskAKTU',
  description: 'Search notes, PYQs and study materials on CampusDeskAKTU.',
}

async function searchNotices(q: string) {
  try {
    const service: any = createServiceClient()
    const safe = q.replace(/[%_]/g, '')
    if (!safe) return []
    const { data } = await service
      .from('notices')
      .select('id, title, slug, category, excerpt, published_at')
      .eq('is_published', true)
      .or(`title.ilike.%${safe}%,excerpt.ilike.%${safe}%`)
      .order('published_at', { ascending: false })
      .limit(5) as any
    return data || []
  } catch {
    return []
  }
}

async function searchResources(q: string) {
  try {
    const supabase = createServiceClient()
    const { data } = await supabase
      .from('resources')
      .select('id, title, description, download_count, resource_types(name, icon), subjects(name), courses(name, code)')
      .eq('is_published', true)
      .or(`title.ilike.%${q}%,description.ilike.%${q}%`)
      .order('download_count', { ascending: false })
      .limit(60) as any
    if (data && data.length > 0) return data
    // DB unavailable/empty → search the catalog manifest instead
    return manifestSearch(await getManifest(), q)
      .sort((a: any, b: any) => (b.download_count || 0) - (a.download_count || 0))
      .slice(0, 60)
      .map(manifestToRow)
  } catch {
    try {
      return manifestSearch(await getManifest(), q)
        .sort((a: any, b: any) => (b.download_count || 0) - (a.download_count || 0))
        .slice(0, 60)
        .map(manifestToRow)
    } catch {
      return []
    }
  }
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams
  const query = q.trim()
  const [results, noticeHits] = query
    ? await Promise.all([searchResources(query), searchNotices(query)])
    : [[], []]

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px 80px' }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <Link href="/" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Back to Home</Link>
          <h1 style={{ fontSize: 30, fontWeight: 900, color: '#0f172a', margin: '12px 0 6px' }}>
            {query ? <>Results for &ldquo;{query}&rdquo;</> : 'Search CampusDeskAKTU'}
          </h1>
          <p style={{ color: '#64748b', fontSize: 15, margin: 0 }}>
            {query
              ? `${results.length} resource${results.length === 1 ? '' : 's'}${noticeHits.length ? ` + ${noticeHits.length} announcement${noticeHits.length === 1 ? '' : 's'}` : ''} found`
              : 'Type in the search bar above to find notes, PYQs and study materials.'}
          </p>
        </div>

        {/* Search again */}
        <form action="/search" method="get" style={{ display: 'flex', gap: 10, marginBottom: 32, maxWidth: 640 }}>
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="Search notes, PYQs, subjects…"
            style={{ flex: 1, padding: '13px 18px', border: '1.5px solid #e2e8f0', borderRadius: 12, fontSize: 15, outline: 'none', background: '#fff' }}
          />
          <button type="submit" style={{ padding: '13px 26px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 12, cursor: 'pointer' }}>
            Search
          </button>
        </form>

        {/* Results */}
        {query && results.length === 0 && noticeHits.length === 0 && (
          <div style={{ background: '#fff', borderRadius: 16, padding: '56px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 52, marginBottom: 14 }}>🔍</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>No results found</h3>
            <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>
              We couldn&apos;t find anything for &ldquo;{query}&rdquo;. Try different keywords, or request the content below.
            </p>
            <a href="/#content-request" style={{ display: 'inline-block', padding: '12px 26px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, fontWeight: 700, fontSize: 15, textDecoration: 'none' }}>
              Request This Content
            </a>
          </div>
        )}

        {/* Matching notices/announcements — direct links to dedicated pages */}
        {noticeHits.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: '0 0 12px' }}>📢 Related Announcements</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {noticeHits.map((n: any) => (
                <Link key={n.id} href={`/notices/${n.slug}`} style={{ background: '#fff', borderRadius: 14, padding: '14px 18px', border: '1.5px solid #e0e7ff', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ fontSize: 24 }}>📢</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{n.title}</div>
                    {n.excerpt && <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.excerpt}</div>}
                  </div>
                  <span style={{ color: '#2563eb', fontWeight: 700, fontSize: 13, flexShrink: 0 }}>Open →</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 18 }}>
            {results.map((r: any) => (
              <Link
                key={r.id}
                href={`/resources/${r.id}`}
                style={{ background: '#fff', borderRadius: 16, padding: 22, border: '1.5px solid #f1f5f9', textDecoration: 'none', display: 'block', transition: 'transform 0.15s, box-shadow 0.15s' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 20 }}>{r.resource_types?.icon || '📄'}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '3px 9px', borderRadius: 999, textTransform: 'uppercase' }}>
                    {r.resource_types?.name || 'Resource'}
                  </span>
                  {r.subjects?.name && (
                    <span style={{ fontSize: 11, color: '#64748b', background: '#f1f5f9', padding: '3px 9px', borderRadius: 999 }}>
                      {r.subjects.name}
                    </span>
                  )}
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</h3>
                {r.description && (
                  <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {r.description}
                  </p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#94a3b8' }}>
                  <span>{r.courses?.name || ''}</span>
                  <span>⬇️ {r.download_count || 0}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
