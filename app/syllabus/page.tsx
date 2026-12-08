export const revalidate = 60

export const metadata = {
  title: 'Syllabus — AKTU Course Syllabus',
  description: 'Download complete syllabus for all AKTU programmes. BCA, B.Tech, MCA syllabus documents for all semesters.',
  keywords: ['AKTU syllabus', 'BCA syllabus', 'B.Tech syllabus', 'MCA syllabus'],
}

import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestByTypeSlug, manifestToRow } from '@/lib/manifest'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdesk-uak2.vercel.app'

export default async function SyllabusPage() {
  let syllabi: any[] = []

  try {
    const service = createServiceClient()
    const { data: sylType } = await service
      .from('resource_types').select('id').eq('slug', 'syllabus').maybeSingle() as any

    const { data } = await service
      .from('resources')
      .select('id, title, description, year, download_count, created_at, subjects(name,code), courses(name,code), semesters(name,semester_number), universities(name,short_name)')
      .eq('is_published', true)
      .eq('status', 'approved')
      .eq('resource_type_id', sylType?.id || '00000000-0000-0000-0000-000000000000')
      .order('created_at', { ascending: false })
      .limit(60) as any
    syllabi = data || []
  } catch {}

  // DB unavailable or empty → fall back to the public catalog manifest
  if (syllabi.length === 0) {
    try {
      syllabi = manifestByTypeSlug(await getManifest(), 'syllabus').map(manifestToRow)
    } catch {}
  }

  const G = ['linear-gradient(135deg,#059669,#0d9488)','linear-gradient(135deg,#2563eb,#4f46e5)','linear-gradient(135deg,#7c3aed,#6d28d9)','linear-gradient(135deg,#f97316,#ef4444)']

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={[
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
            { '@type': 'ListItem', position: 2, name: 'Syllabus', item: `${BASE}/syllabus` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'AKTU Course Syllabus',
          description: 'Complete syllabus documents for all AKTU programmes — BCA, B.Tech, MCA, all semesters.',
          url: `${BASE}/syllabus`,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: syllabi.slice(0, 50).map((s: any, i: number) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: s.title,
              url: `${BASE}/resources/${s.id}`,
            })),
          },
        },
      ]} />
      <div style={{ background: 'linear-gradient(135deg,#059669,#0d9488)', padding: '48px 24px 40px', color: '#fff' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14 }}>← Home</Link>
          <h1 style={{ fontSize: 36, fontWeight: 900, margin: '12px 0 8px' }}>📋 Syllabus</h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, margin: 0 }}>Complete syllabus for all AKTU programmes</p>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {syllabi.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <h3 style={{ color: '#0f172a', margin: '0 0 8px' }}>No syllabus available yet</h3>
            <p style={{ color: '#64748b', fontSize: 15 }}>Syllabus documents will appear here once uploaded and approved</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {syllabi.map((s, i) => (
              <Link key={s.id} href={'/resources/' + s.id} style={{ textDecoration: 'none', display: 'block' }}>
                <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                  <div style={{ height: 4, background: G[i % G.length] }} />
                  <div style={{ padding: 20 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#059669', textTransform: 'uppercase', marginBottom: 6 }}>
                      {(s.courses as any)?.code || ''} · {(s.universities as any)?.short_name || ''}
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.3 }}>{s.title}</h3>
                    <div style={{ fontSize: 12, color: '#94a3b8' }}>
                      Sem {(s.semesters as any)?.semester_number || '—'} · ⬇️ {s.download_count || 0}
                    </div>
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
