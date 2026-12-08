export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Notes — Study Notes for All AKTU Subjects',
  description: 'Download free study notes for BCA, B.Tech CSE, B.Tech IT, MCA and all other AKTU courses. Detailed lecture notes for every subject and unit.',
  keywords: ['AKTU notes', 'BCA notes', 'B.Tech notes', 'study notes', 'lecture notes'],
}

import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestByTypeSlug, manifestToRow } from '@/lib/manifest'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'

const BASE = 'https://campusdesk-uak2.vercel.app'

export default async function NotesPage() {
  let notes: any[] = []
  let courses: any[] = []

  try {
    const service = createServiceClient()
    const { data: notesType } = await service
      .from('resource_types').select('id').eq('slug', 'notes').single() as any

    const [n, c] = await Promise.all([
      service.from('resources')
        .select('id, title, description, year, download_count, view_count, created_at, subjects(name,code), courses(name,code), semesters(name,semester_number)')
        .eq('is_published', true)
        .eq('status', 'approved')
        .eq('resource_type_id', notesType?.id || '')
        .order('created_at', { ascending: false })
        .limit(50),
      service.from('courses').select('id,name,code').eq('is_active', true).order('name'),
    ]) as any[]
    notes = n.data || []
    courses = c.data || []
  } catch {}

  // DB unavailable or empty → fall back to the public catalog manifest
  if (notes.length === 0) {
    try {
      notes = manifestByTypeSlug(await getManifest(), 'notes').map(manifestToRow)
    } catch {}
  }

  const G = ['linear-gradient(135deg,#2563eb,#4f46e5)','linear-gradient(135deg,#059669,#0d9488)','linear-gradient(135deg,#7c3aed,#6d28d9)','linear-gradient(135deg,#f97316,#ef4444)']

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={[
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: BASE },
            { '@type': 'ListItem', position: 2, name: 'Notes', item: `${BASE}/notes` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'AKTU Notes — Study Notes for All Subjects',
          description: 'Free detailed study notes for BCA, B.Tech CSE, B.Tech IT, MCA and all AKTU courses.',
          url: `${BASE}/notes`,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: notes.slice(0, 50).map((n: any, i: number) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: n.title,
              url: `${BASE}/resources/${n.id}`,
            })),
          },
        },
      ]} />
      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#2563eb,#4f46e5)', padding: '48px 24px 40px', color: '#fff' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <Link href="/" style={{ color: 'rgba(255,255,255,0.7)', textDecoration: 'none', fontSize: 14 }}>← Home</Link>
          <h1 style={{ fontSize: 36, fontWeight: 900, margin: '12px 0 8px' }}>📝 Notes</h1>
          <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, margin: 0 }}>Detailed study notes for all AKTU subjects</p>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {notes.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📝</div>
            <h3 style={{ color: '#0f172a', margin: '0 0 8px' }}>No notes available yet</h3>
            <p style={{ color: '#64748b', fontSize: 15 }}>Resources will appear here once approved by the Super Admin</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {notes.map((note, i) => (
              <Link key={note.id} href={'/resources/' + note.id} style={{ textDecoration: 'none', display: 'block' }}>
                <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', transition: 'transform 0.2s,box-shadow 0.2s' }}>
                  <div style={{ height: 4, background: G[i % G.length] }} />
                  <div style={{ padding: 20 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', marginBottom: 6 }}>
                      {(note.subjects as any)?.name || 'General'} · {(note.courses as any)?.code || ''}
                    </div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.3 }}>{note.title}</h3>
                    {note.description && <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5 }}>{note.description.slice(0, 100)}{note.description.length > 100 ? '…' : ''}</p>}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
                      <span>⬇️ {note.download_count || 0} · 👁️ {note.view_count || 0}</span>
                      {note.year && <span>📅 {note.year}</span>}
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
