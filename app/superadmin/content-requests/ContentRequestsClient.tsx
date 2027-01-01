'use client'
import { useState } from 'react'

const statusStyle = (s: string) => ({ padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: s === 'fulfilled' ? '#dcfce7' : s === 'in_progress' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#eff6ff', color: s === 'fulfilled' ? '#16a34a' : s === 'in_progress' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#3b82f6' } as any)

export default function ContentRequestsClient({ requests: initial }: { requests: any[] }) {
  const [requests, setRequests] = useState(initial)
  const [filter, setFilter] = useState('all')
  const [updating, setUpdating] = useState<string | null>(null)

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter)

  async function updateStatus(id: string, status: string) {
    setUpdating(id)
    try {
      const res = await fetch(`/api/superadmin/content-requests/${id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
      if (res.ok) setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r))
    } catch {} finally { setUpdating(null) }
  }

  const tabs = [['all','All'],['pending','Pending'],['in_progress','In Progress'],['fulfilled','Fulfilled'],['rejected','Rejected']]

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {tabs.map(([v, l]) => (
          <button key={v} type="button" onClick={() => setFilter(v)}
            style={{ padding: '8px 16px', borderRadius: 10, fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer', background: filter === v ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#f1f5f9', color: filter === v ? '#fff' : '#475569' }}>
            {l} ({v === 'all' ? requests.length : requests.filter(r => r.status === v).length})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', color: '#94a3b8', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
          <div style={{ fontWeight: 600 }}>No {filter !== 'all' ? filter : ''} requests</div>
        </div>
      ) : filtered.map(r => (
        <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '18px 22px', marginBottom: 12, boxShadow: '0 2px 6px rgba(0,0,0,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' as any }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
              <span style={statusStyle(r.status)}>{r.status.replace('_', ' ')}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#6366f1', background: '#eef2ff', padding: '3px 8px', borderRadius: 6 }}>{r.resource_type}</span>
            </div>
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 4 }}>{r.subject_name}</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              {r.courses?.code && <span>{r.courses.code} · </span>}
              {r.semesters?.semester_number && <span>Sem {r.semesters.semester_number} · </span>}
              {r.profiles?.email
                ? <span>{r.profiles.full_name || r.profiles.email} · </span>
                : (r.name || r.email) && <span>👤 {r.name || ''}{r.email ? ` · ${r.email}` : ''}{r.mobile ? ` · ${r.mobile}` : ''} · </span>}
              {new Date(r.created_at).toLocaleDateString('en-IN')}
            </div>
            {r.description && <div style={{ fontSize: 13, color: '#64748b', marginTop: 6 }}>{r.description}</div>}
          </div>
          <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' as any }}>
            {r.status === 'pending' && (
              <button type="button" onClick={() => updateStatus(r.id, 'in_progress')} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#fef9c3', color: '#ca8a04', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                In Progress
              </button>
            )}
            {(r.status === 'pending' || r.status === 'in_progress') && (
              <button type="button" onClick={() => updateStatus(r.id, 'fulfilled')} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#dcfce7', color: '#16a34a', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                ✅ Fulfilled
              </button>
            )}
            {r.status !== 'rejected' && r.status !== 'fulfilled' && (
              <button type="button" onClick={() => updateStatus(r.id, 'rejected')} disabled={updating === r.id}
                style={{ padding: '6px 12px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                Reject
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
