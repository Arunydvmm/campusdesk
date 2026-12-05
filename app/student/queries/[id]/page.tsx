export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'
import { notFound } from 'next/navigation'

const statusStyle = (s: string) => ({
  padding: '4px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700,
  background: s === 'resolved' ? '#dcfce7' : s === 'open' ? '#eff6ff' : s === 'in_progress' ? '#fef9c3' : '#f1f5f9',
  color:      s === 'resolved' ? '#16a34a' : s === 'open' ? '#2563eb' : s === 'in_progress' ? '#ca8a04' : '#64748b',
} as any)

const priorityStyle = (p: string) => ({
  padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700,
  background: p === 'high' ? '#fef2f2' : p === 'medium' ? '#fff7ed' : '#f8fafc',
  color:      p === 'high' ? '#dc2626' : p === 'medium' ? '#ea580c' : '#64748b',
} as any)

export default async function QueryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ color: '#0f172a' }}>Please sign in to view this query</h2>
        <a href="/sign-in" style={{ display: 'inline-block', marginTop: 16, padding: '10px 24px', background: '#2563eb', color: '#fff', borderRadius: 10, textDecoration: 'none', fontWeight: 700 }}>Sign In</a>
      </div>
    )
  }

  const { id } = await params
  const service = createServiceClient()

  let query: any = null
  let responses: any[] = []
  let resourceTitle: string | null = null

  try {
    const { data: q } = await service
      .from('queries')
      .select('id, title, description, status, category, priority, created_at, updated_at, student_id, resource_id')
      .eq('id', id)
      .maybeSingle() as any

    // Students can only see their own queries; admins/super_admins can see all
    const isStaff = profile.role === 'admin' || profile.role === 'super_admin'
    if (q && (isStaff || q.student_id === profile.id)) {
      query = q
    }

    if (query) {
      const { data: res } = await service
        .from('query_responses')
        .select('id, response_text, created_at, responder_id')
        .eq('query_id', id)
        .order('created_at', { ascending: true }) as any
      responses = res || []

      if (query.resource_id) {
        const { data: r } = await service.from('resources').select('title').eq('id', query.resource_id).maybeSingle() as any
        resourceTitle = r?.title || null
      }

      // Resolve responder names
      const responderIds = [...new Set(responses.map((r: any) => r.responder_id).filter(Boolean))]
      if (responderIds.length > 0) {
        const { data: profiles } = await service.from('profiles').select('id, full_name, email').in('id', responderIds) as any
        const map = Object.fromEntries((profiles || []).map((p: any) => [p.id, p]))
        responses = responses.map((r: any) => ({ ...r, responder: map[r.responder_id] || null }))
      }
    }
  } catch {}

  if (!query) notFound()

  return (
    <div style={{ padding: '32px 24px', maxWidth: 800, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/student/queries" style={{ color: '#059669', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← My Queries</Link>

      {/* Query card */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginTop: 20, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <span style={statusStyle(query.status)}>{query.status?.replace('_', ' ')}</span>
          {query.category && <span style={{ padding: '3px 10px', borderRadius: 6, fontSize: 12, background: '#f8fafc', color: '#64748b', fontWeight: 600 }}>{query.category}</span>}
          {query.priority && <span style={priorityStyle(query.priority)}>{query.priority} priority</span>}
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: '#0f172a', margin: '0 0 12px' }}>{query.title}</h1>
        <p style={{ fontSize: 15, color: '#475569', lineHeight: 1.7, margin: '0 0 16px', whiteSpace: 'pre-wrap' }}>{query.description}</p>
        <div style={{ display: 'flex', gap: 20, fontSize: 12, color: '#94a3b8', flexWrap: 'wrap' }}>
          <span>Submitted {new Date(query.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          {query.updated_at !== query.created_at && <span>Updated {new Date(query.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
          {resourceTitle && <span>📎 Related: {resourceTitle}</span>}
        </div>
      </div>

      {/* Responses */}
      <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', marginBottom: 16 }}>
        💬 Responses {responses.length > 0 && `(${responses.length})`}
      </h2>

      {responses.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 32, textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>⏳</div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>No responses yet</div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>Our team will get back to you soon.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {responses.map((r: any) => (
            <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '18px 22px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 999, background: 'linear-gradient(135deg,#059669,#10b981)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 13 }}>
                    {(r.responder?.full_name || 'A')[0].toUpperCase()}
                  </div>
                  <span style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{r.responder?.full_name || 'CampusDesk Team'}</span>
                </div>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{new Date(r.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap' }}>{r.response_text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
