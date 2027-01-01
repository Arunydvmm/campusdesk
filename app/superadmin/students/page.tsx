export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { formatDate } from '@/lib/datetime'

const SOURCE_LABEL: Record<string, { label: string; color: string }> = {
  content_request: { label: 'Content request', color: '#eef2ff' },
  query:           { label: 'Query',           color: '#e0e7ff' },
  contact:         { label: 'Contact form',    color: '#ffedd5' },
  unknown:         { label: 'Other',           color: '#f1f5f9' },
}

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string; source?: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ color: '#0f172a' }}>Super admin access required</h2>
          <Link href="/superadmin-login" style={{ color: '#7c3aed', fontWeight: 700 }}>Sign in →</Link>
        </div>
      </div>
    )
  }

  const { q, source } = await searchParams
  const service = createServiceClient()

  let qb = service
    .from('student_emails')
    .select('id, email, name, source, created_at, last_seen_at, unsubscribed_at')
    .order('last_seen_at', { ascending: false })
    .limit(1000) as any
  if (q) qb = qb.or(`email.ilike.%${q}%,name.ilike.%${q}%`)
  if (source) qb = qb.eq('source', source)

  const { data: students, count } = await qb
  const list = students || []

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 24px', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

        <div style={{ margin: '20px 0 8px' }}>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>🎓 Student Directory</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>
            {count ?? list.length} recorded email{(count ?? list.length) === 1 ? '' : 's'} — collected automatically from content requests, queries & contact form
          </p>
        </div>

        <form method="GET" style={{ display: 'flex', gap: 8, margin: '16px 0 24px', flexWrap: 'wrap' as any }}>
          <input name="q" defaultValue={q || ''} placeholder="Search name or email…" style={{ padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 14, minWidth: 260, outline: 'none', background: '#fff' }} />
          <select name="source" defaultValue={source || ''} style={{ padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 9, fontSize: 13, background: '#fff' }}>
            <option value="">All sources</option>
            <option value="content_request">Content requests</option>
            <option value="query">Queries</option>
            <option value="contact">Contact form</option>
          </select>
          <button type="submit" style={{ padding: '10px 20px', background: '#7c3aed', color: '#fff', border: 'none', borderRadius: 9, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>Search</button>
          {(q || source) && <Link href="/superadmin/students" style={{ fontSize: 13, color: '#64748b', fontWeight: 600, alignSelf: 'center' }}>✕ Clear</Link>}
          <Link href={`/superadmin/email?audience=students`} style={{ marginLeft: 'auto', alignSelf: 'center', padding: '10px 18px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 9, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
            📣 Email all students
          </Link>
        </form>

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          {list.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>🎓</div>
              <div style={{ fontWeight: 600 }}>No student emails recorded yet</div>
              <div style={{ fontSize: 13, marginTop: 6 }}>Emails appear automatically when students submit content requests, queries, or contact messages.</div>
            </div>
          )}

          {list.map((s: any, i: number) => {
            const src = SOURCE_LABEL[s.source] || SOURCE_LABEL.unknown
            return (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 24px', borderTop: i === 0 ? 'none' : '1px solid #f1f5f9' }}>
                <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 15, flexShrink: 0 }}>
                  {(s.name || s.email || '?')[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{s.name || '—'}</div>
                  <div style={{ fontSize: 13, color: '#2563eb' }}>{s.email}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0, flexWrap: 'wrap' as any, justifyContent: 'flex-end' }}>
                  <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: src.color, color: '#475569' }}>{src.label}</span>
                  {s.unsubscribed_at && (
                    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: '#fee2e2', color: '#b91c1c' }}>Unsubscribed</span>
                  )}
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>seen {formatDate(s.last_seen_at)}</span>
                  <Link href={`/superadmin/email?to=${encodeURIComponent(s.email)}`} style={{ padding: '6px 14px', background: '#eef2ff', color: '#4338ca', borderRadius: 8, fontWeight: 700, fontSize: 12, textDecoration: 'none' }}>
                    ✉️ Email
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
