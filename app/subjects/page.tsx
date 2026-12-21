export const dynamic = 'force-dynamic'
export const revalidate = 60

import Link from 'next/link'
import type { Metadata } from 'next'
import { createServiceClient } from '@/lib/supabase/server'
import SubjectBrowser from '@/components/SubjectBrowser'
import JsonLd from '@/components/JsonLd'

export const metadata: Metadata = {
  title: 'Browse Subjects — All AKTU Subjects & Study Material — CampusDeskAKTU',
  description: 'Choose any AKTU subject to see all its notes, PYQs, syllabus, solved papers and study materials — BCA, B.Tech, MCA and more.',
  alternates: { canonical: '/subjects' },
}

const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

export default async function SubjectsPage() {
  let subjects: any[] = []

  try {
    const service: any = createServiceClient()
    const [subRes, resRes] = await Promise.all([
      service.from('subjects')
        .select('id, name, code, semester_id, semesters(id, semester_number, course_id, courses(name, code))')
        .eq('is_active', true)
        .order('name')
        .limit(2000) as any,
      service.from('resources')
        .select('subject_id')
        .eq('is_published', true)
        .eq('status', 'approved')
        .limit(20000) as any,
    ])

    const counts = new Map<string, number>()
    for (const r of resRes.data || []) {
      if (r.subject_id) counts.set(r.subject_id, (counts.get(r.subject_id) || 0) + 1)
    }

    subjects = (subRes.data || []).map((s: any) => ({
      ...s,
      resource_count: counts.get(s.id) || 0,
    }))
  } catch {}

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'AKTU Subjects',
        description: 'Browse all AKTU subjects and their study materials.',
        url: `${BASE}/subjects`,
      }} />
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '48px 24px 80px' }}>
        <div style={{ marginBottom: 32 }}>
          <Link href="/" style={{ color: '#2563eb', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Back to Home</Link>
          <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: '12px 0 8px' }}>📖 Browse by Subject</h1>
          <p style={{ color: '#64748b', fontSize: 15, maxWidth: 620, margin: 0 }}>
            Pick a course, semester and subject to see all its notes, PYQs, syllabus and study materials in one place.
          </p>
        </div>

        {subjects.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 16, padding: '56px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
            <div style={{ fontSize: 48, marginBottom: 14 }}>📚</div>
            <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>Subjects coming soon</h3>
            <p style={{ color: '#64748b', fontSize: 14 }}>Academic structure is being set up. Browse resources directly from the homepage.</p>
          </div>
        ) : (
          <>
            <SubjectBrowser subjects={subjects} />

            {/* Full subject index */}
            <h2 style={{ fontSize: 20, fontWeight: 900, color: '#0f172a', margin: '8px 0 16px' }}>All Subjects ({subjects.length})</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
              {subjects.map((s: any) => (
                <Link key={s.id} href={`/subjects/${s.id}`} style={{ background: '#fff', borderRadius: 14, padding: '16px 18px', border: '1.5px solid #f1f5f9', textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                      {s.code}{s.semesters?.courses?.code ? ` · ${s.semesters.courses.code}` : ''}{s.semesters?.semester_number ? ` · Sem ${s.semesters.semester_number}` : ''}
                    </div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: s.resource_count > 0 ? '#2563eb' : '#cbd5e1', flexShrink: 0 }}>
                    {s.resource_count > 0 ? `${s.resource_count} 📄` : '—'}
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
