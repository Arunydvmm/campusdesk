export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import { getManifest, manifestResources, manifestToRow } from '@/lib/manifest'
import JsonLd from '@/components/JsonLd'
import ShareButtons from '@/components/ShareButtons'

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

async function getSubject(id: string) {
  try {
    const service: any = createServiceClient()
    const { data } = await service
      .from('subjects')
      .select('id, name, code, description, semesters(semester_number, courses(name, code))')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle() as any
    return data || null
  } catch { return null }
}

async function getSubjectResources(id: string) {
  try {
    const service: any = createServiceClient()
    const { data, error } = await service
      .from('resources')
      .select('id, title, description, year, download_count, view_count, created_at, resource_types(name, icon, slug), courses(name, code), semesters(semester_number)')
      .eq('subject_id', id)
      .eq('is_published', true)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(200) as any
    if (!error && data) return data
  } catch {}
  try {
    const m = await getManifest()
    return manifestResources(m).filter((r: any) => r.subject_id === id).slice(0, 200).map(manifestToRow)
  } catch { return [] }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const s = await getSubject(id)
  if (!s) return { title: 'Subject — CampusDeskAKTU' }
  const course = (s.semesters as any)?.courses
  const desc = `${s.name} ${s.code || ''} study material — notes, PYQs, syllabus and solved papers${course ? ` for ${course.code}` : ''}. Free downloads for AKTU students.`
  return {
    title: `${s.name} Notes, PYQs & Study Material — CampusDeskAKTU`,
    description: desc,
    alternates: { canonical: `/subjects/${s.id}` },
    openGraph: { title: `${s.name} Study Material — CampusDeskAKTU`, description: desc, type: 'website' },
  }
}

export default async function SubjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const subject = await getSubject(id)
  if (!subject) notFound()

  const resources = await getSubjectResources(id)
  const course = (subject.semesters as any)?.courses
  const semNum = (subject.semesters as any)?.semester_number

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `${subject.name} Study Material`,
        description: `Notes, PYQs and study materials for ${subject.name} (${subject.code || ''})`,
        url: `${BASE}/subjects/${subject.id}`,
      }} />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px 80px' }}>
        <Link href="/subjects" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← All Subjects</Link>

        <div style={{ margin: '16px 0 8px' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
            {course?.code && <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: '#eff6ff', color: '#2563eb' }}>{course.code}</span>}
            {semNum && <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: '#f1f5f9', color: '#475569' }}>Sem {semNum}</span>}
            <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 999, background: '#f5f3ff', color: '#7c3aed' }}>{subject.code}</span>
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: '0 0 8px' }}>{subject.name}</h1>
          <p style={{ color: '#64748b', fontSize: 15, margin: 0 }}>
            {resources.length} resource{resources.length === 1 ? '' : 's'} — notes, PYQs, syllabus and study material
          </p>
        </div>

        <div style={{ margin: '20px 0 28px' }}>
          <ShareButtons url={`/subjects/${subject.id}`} title={`${subject.name} study material — CampusDeskAKTU`} />
        </div>

        {resources.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '56px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 14 }}>📭</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>No resources for {subject.name} yet</h3>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20 }}>Check back soon — new uploads are added regularly.</p>
            <Link href="/#content-request" style={{ display: 'inline-block', padding: '12px 26px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 12, fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>
              Request This Subject
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 16 }}>
            {resources.map((r: any) => (
              <Link key={r.id} href={`/resources/${r.id}`} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: '20px 22px', textDecoration: 'none', color: 'inherit', transition: 'transform .15s, box-shadow .15s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 20 }}>{r.resource_types?.icon || '📄'}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '3px 9px', borderRadius: 999, textTransform: 'uppercase' }}>
                    {r.resource_types?.name || 'Resource'}
                  </span>
                  {r.year && <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>{r.year}</span>}
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', margin: '0 0 8px', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.title}</h3>
                {r.description && (
                  <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 10px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.description}</p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
                  <span>Sem {(r.semesters as any)?.semester_number || '—'}</span>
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
