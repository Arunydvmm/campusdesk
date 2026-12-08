export const revalidate = 60

export const metadata = {
  title: 'Notes — Study Notes for All AKTU Subjects',
  description: 'Download free study notes for BCA, B.Tech CSE, B.Tech IT, MCA and all other AKTU courses. Detailed lecture notes for every subject and unit.',
  keywords: ['AKTU notes', 'BCA notes', 'B.Tech notes', 'study notes', 'lecture notes'],
}

import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestByTypeSlug, manifestToRow } from '@/lib/manifest'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdesk-uak2.vercel.app'

export default async function NotesPage() {
  let notes: any[] = []
  let courses: any[] = []

  try {
    const service = createServiceClient()
    const { data: notesType } = await service
      .from('resource_types').select('id').eq('slug', 'notes').single() as any

    const [n, c] = await Promise.all([
      service.from('resources')
        .select('id, title, description, year, download_count, view_count, created_at, tags, unit_id, subjects(name,code), courses(name,code), semesters(name,semester_number), units(unit_number,name)')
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

  // Split notes into "Unit Wise" vs "Complete Notes".
  // A note is unit-wise when it is linked to a unit (unit_id) or its
  // title/description/tags mention a specific unit (e.g. "Unit 1", "unit-2").
  const UNIT_RE = /\bunit[\s\-_]*\d+\b/i
  function unitLabel(n: any): string | null {
    if (n?.units?.name) return n.units.name
    const m = `${n?.title || ''} ${n?.description || ''}`.match(/\bunit[\s\-_]*(\d+)\b/i)
    return m ? `Unit ${m[1]}` : null
  }
  function isUnitWise(n: any): boolean {
    if (n?.unit_id) return true
    if (UNIT_RE.test(`${n?.title || ''} ${n?.description || ''}`)) return true
    return Array.isArray(n?.tags) && n.tags.some((t: any) => UNIT_RE.test(String(t)))
  }

  const unitWiseNotes = notes.filter(isUnitWise)
  const completeNotes = notes.filter(n => !isUnitWise(n))

  function NoteCard({ note, i }: { note: any; i: number }) {
    const unit = unitLabel(note)
    return (
      <Link href={'/resources/' + note.id} style={{ textDecoration: 'none', display: 'block' }}>
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', transition: 'transform 0.2s,box-shadow 0.2s', height: '100%' }}>
          <div style={{ height: 4, background: G[i % G.length] }} />
          <div style={{ padding: 20 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', textTransform: 'uppercase', marginBottom: 6 }}>
              {(note.subjects as any)?.name || 'General'} · {(note.courses as any)?.code || ''}
            </div>
            {unit && (
              <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 999, background: '#eff6ff', color: '#2563eb', fontSize: 11, fontWeight: 700, marginBottom: 6 }}>{unit}</span>
            )}
            <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.3 }}>{note.title}</h3>
            {note.description && <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5 }}>{note.description.slice(0, 100)}{note.description.length > 100 ? '…' : ''}</p>}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
              <span>⬇️ {note.download_count || 0} · 👁️ {note.view_count || 0}</span>
              {note.year && <span>📅 {note.year}</span>}
            </div>
          </div>
        </div>
      </Link>
    )
  }

  function NoteGrid({ items, offset = 0 }: { items: any[]; offset?: number }) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
        {items.map((note, i) => <NoteCard key={note.id} note={note} i={offset + i} />)}
      </div>
    )
  }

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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>
            {unitWiseNotes.length > 0 && (
              <section>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📑</div>
                  <div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0 }}>Unit Wise Notes</h2>
                    <p style={{ fontSize: 13, color: '#64748b', margin: '2px 0 0' }}>{unitWiseNotes.length} notes covering individual units</p>
                  </div>
                </div>
                <NoteGrid items={unitWiseNotes} />
              </section>
            )}
            {completeNotes.length > 0 && (
              <section>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#059669,#0d9488)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>📘</div>
                  <div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0 }}>Complete Notes</h2>
                    <p style={{ fontSize: 13, color: '#64748b', margin: '2px 0 0' }}>{completeNotes.length} full-subject notes covering all units</p>
                  </div>
                </div>
                <NoteGrid items={completeNotes} offset={unitWiseNotes.length} />
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
