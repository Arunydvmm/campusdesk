export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function SubjectsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return <div style={{ padding: 40, textAlign: 'center' }}><a href="/superadmin-login" style={{ color: '#7c3aed' }}>Sign in as Super Admin</a></div>
  }

  let subjects: any[] = []
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('subjects')
      .select('id, name, code, credits, is_active, universities(name,short_name), courses(name,code), semesters(name,semester_number)')
      .order('name') as any
    subjects = data || []
  } catch {}

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📖 Subjects</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>{subjects.length} subjects</p>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px', gap: 12, padding: '14px 20px', background: '#f8fafc', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as any }}>
          <span>Subject</span><span>Course</span><span>Semester</span><span>University</span><span>Status</span>
        </div>
        {subjects.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>No subjects found. Add via seed data.</div>
        ) : subjects.map((s, i) => (
          <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 80px', gap: 12, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{s.name}</div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{s.code}{s.credits ? ` · ${s.credits} credits` : ''}</div>
            </div>
            <div style={{ fontSize: 13, color: '#475569' }}>{(s.courses as any)?.code || '—'}</div>
            <div style={{ fontSize: 13, color: '#475569' }}>Sem {(s.semesters as any)?.semester_number || '—'}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{(s.universities as any)?.short_name || '—'}</div>
            <div>
              <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: s.is_active ? '#dcfce7' : '#fee2e2', color: s.is_active ? '#16a34a' : '#dc2626' }}>
                {s.is_active ? 'On' : 'Off'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
