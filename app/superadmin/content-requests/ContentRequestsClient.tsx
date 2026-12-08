'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatDateTime } from '@/lib/datetime'

interface Req {
  id: string
  type: string
  name: string
  email: string
  mobile?: string | null
  details: string
  resource_id?: string | null
  status: string
  created_at: string
}

const STATUS_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  new:         { bg: '#eff6ff', color: '#2563eb', label: '🆕 New' },
  in_progress: { bg: '#fef9c3', color: '#ca8a04', label: '⏳ In Progress' },
  done:        { bg: '#dcfce7', color: '#16a34a', label: '✅ Done' },
}

const TYPE_STYLE: Record<string, { bg: string; color: string; label: string }> = {
  request: { bg: '#f5f3ff', color: '#7c3aed', label: '📝 Content Request' },
  report:  { bg: '#fff7ed', color: '#ea580c', label: '🚩 Issue Report' },
}

export default function ContentRequestsClient({ initialRequests, loadError }: { initialRequests: Req[]; loadError?: string }) {
  const [requests, setRequests] = useState<Req[]>(initialRequests)
  const [filter, setFilter] = useState<'all' | 'new' | 'in_progress' | 'done'>('all')
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter)
  const counts = {
    all: requests.length,
    new: requests.filter(r => r.status === 'new').length,
    in_progress: requests.filter(r => r.status === 'in_progress').length,
    done: requests.filter(r => r.status === 'done').length,
  }

  async function setStatus(id: string, status: string) {
    setUpdating(id); setError(null)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Update failed'); return }
      setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r))
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUpdating(null)
    }
  }

  if (loadError) {
    return (
      <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 12, padding: 20, color: '#dc2626', fontSize: 14 }}>
        ⚠️ Could not load requests: {loadError}
        {loadError.includes('does not exist') || loadError.includes('permission')
          ? ' — run supabase/migrations/010_content_requests.sql and 013_fix_content_requests_grants.sql in Supabase SQL Editor.'
          : ''}
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {error && (
        <div style={{ padding: '12px 16px', borderRadius: 10, fontSize: 14, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>❌ {error}</div>
      )}

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 10, padding: 4, width: 'fit-content', flexWrap: 'wrap' }}>
        {(['all', 'new', 'in_progress', 'done'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{
              padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: 'none', cursor: 'pointer',
              background: filter === f ? '#fff' : 'transparent',
              color: filter === f ? '#7c3aed' : '#64748b',
              boxShadow: filter === f ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}>
            {f === 'all' ? 'All' : STATUS_STYLE[f].label.replace(/[^\w ]/g, '').trim()}
            <span style={{ marginLeft: 6, padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: filter === f ? '#ede9fe' : '#e2e8f0', color: filter === f ? '#7c3aed' : '#64748b' }}>{counts[f]}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 48, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 10 }}>📭</div>
          <div style={{ fontWeight: 700, color: '#0f172a' }}>No {filter === 'all' ? '' : filter.replace('_', ' ')} requests</div>
          <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>Requests and reports submitted on the site will appear here.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(r => {
            const st = STATUS_STYLE[r.status] || STATUS_STYLE.new
            const tp = TYPE_STYLE[r.type] || TYPE_STYLE.request
            return (
              <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '18px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                  <span style={{ padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: tp.bg, color: tp.color }}>{tp.label}</span>
                  <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                  {r.resource_id && (
                    <Link href={`/resources/${r.resource_id}`} target="_blank" style={{ padding: '3px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#eff6ff', color: '#2563eb', textDecoration: 'none' }}>
                      📄 View resource
                    </Link>
                  )}
                </div>

                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 4 }}>{r.name}</div>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>
                  <a href={`mailto:${r.email}`} style={{ color: '#2563eb', textDecoration: 'none' }}>{r.email}</a>
                  {r.mobile && <span> · {r.mobile}</span>}
                  <span> · {formatDateTime(r.created_at, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div style={{ fontSize: 14, color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-wrap', background: '#f8fafc', borderRadius: 10, padding: '12px 14px' }}>{r.details}</div>

                <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                  {r.status !== 'in_progress' && (
                    <button onClick={() => setStatus(r.id, 'in_progress')} disabled={updating === r.id}
                      style={{ padding: '7px 14px', background: '#fef9c3', color: '#92400e', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                      ⏳ Mark In Progress
                    </button>
                  )}
                  {r.status !== 'done' && (
                    <button onClick={() => setStatus(r.id, 'done')} disabled={updating === r.id}
                      style={{ padding: '7px 14px', background: '#dcfce7', color: '#166534', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                      ✅ Mark Done
                    </button>
                  )}
                  {r.status !== 'new' && (
                    <button onClick={() => setStatus(r.id, 'new')} disabled={updating === r.id}
                      style={{ padding: '7px 14px', background: '#f1f5f9', color: '#475569', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                      ↩ Reopen
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
