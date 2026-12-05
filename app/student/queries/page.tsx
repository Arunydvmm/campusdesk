export const dynamic = 'force-dynamic'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getSession } from '@/lib/auth/session'
import Link from 'next/link'

async function getUserQueries(userId: string) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data } = await supabase
      .from('queries')
      .select('id, title, description, status, category, priority, created_at, updated_at, resource_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }) as any
    return data || []
  } catch { return [] }
}

const statusStyle = (s: string) => ({
  padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
  background: s === 'resolved' ? '#dcfce7' : s === 'pending' ? '#eff6ff' : s === 'in_progress' ? '#fef9c3' : '#f1f5f9',
  color:      s === 'resolved' ? '#16a34a' : s === 'pending' ? '#2563eb' : s === 'in_progress' ? '#ca8a04' : '#64748b',
} as any)

const priorityStyle = (p: string) => ({
  padding: '3px 8px', borderRadius: 6, fontSize: 10, fontWeight: 700, marginLeft: 6,
  background: p === 'high' ? '#fef2f2' : p === 'medium' ? '#fff7ed' : '#f8fafc',
  color:      p === 'high' ? '#dc2626' : p === 'medium' ? '#ea580c' : '#64748b',
} as any)

export default async function QueriesPage() {
  const session = await getSession()
  if (!session?.user?.id) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
        <h2 style={{ color: '#0f172a' }}>Please sign in to view your queries</h2>
        <a href="/sign-in" style={{ display: 'inline-block', marginTop: 16, padding: '10px 24px', background: '#2563eb', color: '#fff', borderRadius: 10, textDecoration: 'none', fontWeight: 700 }}>Sign In</a>
      </div>
    )
  }

  const queries = await getUserQueries(session.user.id)
  const counts = {
    open: queries.filter((q: any) => q.status === 'pending').length,
    in_progress: queries.filter((q: any) => q.status === 'in_progress').length,
    resolved: queries.filter((q: any) => q.status === 'resolved').length,
    total: queries.length,
  }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 900, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>💬 My Queries</h1>
          <p style={{ color: '#64748b', marginTop: 4, fontSize: 15 }}>Ask questions, get help from admins</p>
        </div>
        <Link href="/student/queries/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
          + New Query
        </Link>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))', gap: 14, marginBottom: 32 }}>
        {[
          { label: 'Open',        value: counts.open,        color: '#2563eb', bg: '#eff6ff', e: '📬' },
          { label: 'In Progress', value: counts.in_progress, color: '#ca8a04', bg: '#fef9c3', e: '⏳' },
          { label: 'Resolved',    value: counts.resolved,    color: '#16a34a', bg: '#dcfce7', e: '✅' },
          { label: 'Total',       value: counts.total,       color: '#7c3aed', bg: '#f5f3ff', e: '📊' },
        ].map(c => (
          <div key={c.label} style={{ background: '#fff', border: '1.5px solid #f1f5f9', borderRadius: 14, padding: 18, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{c.e}</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 500 }}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Query list */}
      {queries.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 48, textAlign: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>💬</div>
          <h3 style={{ color: '#0f172a', margin: '0 0 8px' }}>No queries yet</h3>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 20 }}>Submit a query and get help from our admin team</p>
          <Link href="/student/queries/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 24px', background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
            Submit First Query
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {queries.map((q: any) => (
            <div key={q.id} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 20, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                    <span style={statusStyle(q.status)}>{q.status?.replace('_', ' ')}</span>
                    {q.category && <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, background: '#f8fafc', color: '#64748b', fontWeight: 600 }}>{q.category}</span>}
                    {q.priority && <span style={priorityStyle(q.priority)}>{q.priority} priority</span>}
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>{q.title}</h3>
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0, lineHeight: 1.5 }}>
                    {q.description?.length > 120 ? q.description.slice(0, 120) + '…' : q.description}
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
                  <Link href={'/student/queries/' + q.id} style={{ padding: '8px 16px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' as any }}>
                    View →
                  </Link>
                </div>
              </div>
              <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #f8fafc', display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
                <span>Submitted {new Date(q.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                {q.updated_at !== q.created_at && <span>Updated {new Date(q.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
