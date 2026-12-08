import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestByTypeSlug, manifestToRow } from '@/lib/manifest'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdesk-uak2.vercel.app'

interface Props {
  slug: string
  title: string
  subtitle: string
  color: string
}

export default async function ResourceTypePage({ slug, title, subtitle, color }: Props) {
  let resources: any[] = []

  try {
    const service = createServiceClient()

    // Find the resource type by slug
    const { data: rt } = await service
      .from('resource_types')
      .select('id, name')
      .eq('slug', slug)
      .maybeSingle() as any

    if (rt?.id) {
      const { data } = await service
        .from('resources')
        .select('id, title, description, year, download_count, view_count, created_at, subjects(name, code), courses(name, code), semesters(name, semester_number)')
        .eq('is_published', true)
        .eq('status', 'approved')
        .eq('resource_type_id', rt.id)
        .order('created_at', { ascending: false })
        .limit(60) as any
      resources = data || []
    }
  } catch {}

  // DB unavailable or empty → fall back to the public catalog manifest (GitHub mirror)
  if (resources.length === 0) {
    try {
      const m = await getManifest()
      resources = manifestByTypeSlug(m, slug).map(manifestToRow)
    } catch {}
  }

  const G = [
    'linear-gradient(135deg,#2563eb,#4f46e5)',
    'linear-gradient(135deg,#059669,#0d9488)',
    'linear-gradient(135deg,#7c3aed,#6d28d9)',
    'linear-gradient(135deg,#f97316,#ef4444)',
    'linear-gradient(135deg,#ec4899,#f43f5e)',
    'linear-gradient(135deg,#0891b2,#06b6d4)',
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={[
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
            { '@type': 'ListItem', position: 2, name: 'Courses', item: `${BASE}/courses` },
            { '@type': 'ListItem', position: 3, name: title, item: `${BASE}/${slug}` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: `${title} — AKTU Study Materials`,
          description: subtitle,
          url: `${BASE}/${slug}`,
          isPartOf: { '@type': 'WebSite', name: 'CampusDesk', url: BASE },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: resources.slice(0, 50).map((r: any, i: number) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: r.title,
              url: `${BASE}/resources/${r.id}`,
            })),
          },
        },
      ]} />
      {/* Header */}
      <div style={{ background: color, padding: '48px 24px 40px', color: '#fff' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14, fontWeight: 500 }}>← Home</Link>
          <h1 style={{ fontSize: 36, fontWeight: 900, margin: '12px 0 8px' }}>{title}</h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, margin: 0 }}>{subtitle}</p>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {resources.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: 56, textAlign: 'center', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>📂</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>No resources yet</h3>
            <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>
              Resources will appear here once they are uploaded and approved by the Super Admin.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' as any }}>
              <Link href="/notes" style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                Browse Notes
              </Link>
              <Link href="/pyqs" style={{ padding: '10px 20px', background: '#f1f5f9', color: '#374151', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
                Browse PYQs
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24, fontWeight: 500 }}>
              {resources.length} resource{resources.length !== 1 ? 's' : ''} available
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
              {resources.map((r: any, i: number) => (
                <Link key={r.id} href={'/resources/' + r.id} style={{ textDecoration: 'none', display: 'block' }}>
                  <div style={{
                    background: '#fff', borderRadius: 16,
                    border: '1.5px solid #f1f5f9', overflow: 'hidden',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                  }}>
                    <div style={{ height: 4, background: G[i % G.length] }} />
                    <div style={{ padding: 20 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase' as any, letterSpacing: '0.05em', marginBottom: 6 }}>
                        {(r.subjects as any)?.name || 'General'}
                        {(r.courses as any)?.code ? ` · ${(r.courses as any).code}` : ''}
                        {(r.semesters as any)?.semester_number ? ` · Sem ${(r.semesters as any).semester_number}` : ''}
                      </div>
                      <h3 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.3 }}>
                        {r.title}
                      </h3>
                      {r.description && (
                        <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5 }}>
                          {r.description.length > 100 ? r.description.slice(0, 100) + '…' : r.description}
                        </p>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#94a3b8' }}>
                        <span>⬇️ {r.download_count || 0} · 👁️ {r.view_count || 0}</span>
                        {r.year && <span style={{ padding: '2px 8px', background: '#f8fafc', borderRadius: 6, fontWeight: 600 }}>📅 {r.year}</span>}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
