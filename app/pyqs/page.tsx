export const revalidate = 60

export const metadata = {
  title: 'Previous Year Questions — AKTU PYQs',
  description: 'Download AKTU previous year question papers for the last 10 years. PYQs for BCA, B.Tech CSE, B.Tech IT, MCA and all semesters.',
  keywords: ['AKTU PYQ', 'previous year questions', 'AKTU question papers', 'BCA PYQ'],
}

import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestByTypeSlug, manifestToRow } from '@/lib/manifest'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdesk-uak2.vercel.app'

export default async function PYQsPage() {
  let pyqs: any[] = []

  try {
    const service = createServiceClient()
    const { data: pyqType } = await service
      .from('resource_types').select('id').eq('slug', 'pyqs').maybeSingle() as any

    const { data } = await service
      .from('resources')
      .select('id, title, description, year, download_count, tags, created_at, subjects(name,code), courses(name,code), semesters(name,semester_number)')
      .eq('is_published', true)
      .eq('status', 'approved')
      .eq('resource_type_id', pyqType?.id || '00000000-0000-0000-0000-000000000000')
      .order('year', { ascending: false })
      .limit(60) as any
    pyqs = data || []
  } catch {}

  // DB unavailable or empty → fall back to the public catalog manifest
  if (pyqs.length === 0) {
    try {
      pyqs = manifestByTypeSlug(await getManifest(), 'pyqs')
        .sort((a: any, b: any) => (b.year || 0) - (a.year || 0))
        .map(manifestToRow)
    } catch {}
  }

  const G = ['linear-gradient(135deg,#f97316,#ef4444)','linear-gradient(135deg,#2563eb,#4f46e5)','linear-gradient(135deg,#059669,#0d9488)','linear-gradient(135deg,#ec4899,#f43f5e)']

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={[
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
            { '@type': 'ListItem', position: 2, name: 'PYQs', item: `${BASE}/pyqs` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'AKTU Previous Year Questions (PYQs)',
          description: 'Free AKTU previous year question papers for the last 10 years — BCA, B.Tech CSE, B.Tech IT, MCA, all semesters.',
          url: `${BASE}/pyqs`,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: pyqs.slice(0, 50).map((p: any, i: number) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: p.title,
              url: `${BASE}/resources/${p.id}`,
            })),
          },
        },
      ]} />
      <div style={{ background: 'linear-gradient(135deg,#f97316,#ef4444)', padding: '48px 24px 40px', color: '#fff' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14 }}>← Home</Link>
          <h1 style={{ fontSize: 36, fontWeight: 900, margin: '12px 0 8px' }}>❓ Previous Year Questions</h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, margin: 0 }}>Last 10 years exam papers for AKTU</p>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {pyqs.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>❓</div>
            <h3 style={{ color: '#0f172a', margin: '0 0 8px' }}>No PYQs available yet</h3>
            <p style={{ color: '#64748b', fontSize: 15 }}>Previous year papers will appear here once uploaded and approved</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {pyqs.map((pyq, i) => (
              <Link key={pyq.id} href={'/resources/' + pyq.id} style={{ textDecoration: 'none', display: 'block' }}>
                <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ height: 4, background: G[i % G.length] }} />
                  <div style={{ padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: '#ea580c', textTransform: 'uppercase' }}>
                        {(pyq.courses as any)?.code || ''} · Sem {(pyq.semesters as any)?.semester_number || ''}
                      </div>
                      {pyq.year && <span style={{ padding: '2px 8px', background: '#fff7ed', color: '#ea580c', borderRadius: 6, fontSize: 11, fontWeight: 700 }}>{pyq.year}</span>}
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 6px', lineHeight: 1.3 }}>{pyq.title}</h3>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>
                      {(pyq.subjects as any)?.name} · ⬇️ {pyq.download_count || 0}
                    </div>
                    {pyq.tags?.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
                        {pyq.tags.slice(0, 3).map((t: string) => (
                          <span key={t} style={{ padding: '2px 8px', background: '#fff7ed', color: '#ea580c', borderRadius: 999, fontSize: 10, fontWeight: 600 }}>{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
