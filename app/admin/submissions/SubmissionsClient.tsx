'use client'
import { useState } from 'react'
import Link from 'next/link'
import { formatDate } from '@/lib/datetime'

interface Resource {
  id: string
  title: string
  status: string
  created_at: string
  subjects: { name: string } | null
  resource_types: { name: string } | null
  reviewer_notes?: string | null
}

interface Props {
  pending: Resource[]
  approved: Resource[]
  rejected: Resource[]
}

export default function SubmissionsClient({ pending: initialPending, approved: initialApproved, rejected: initialRejected }: Props) {
  const [pending, setPending] = useState<Resource[]>(initialPending)
  const [approved] = useState<Resource[]>(initialApproved)
  const [rejected, setRejected] = useState<Resource[]>(initialRejected)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function handleDelete(id: string, title: string, fromGroup: 'pending' | 'rejected') {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return
    setDeleting(id); setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/resources/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) { setErrorMsg(json.error || 'Failed to delete'); return }
      if (fromGroup === 'pending') setPending(prev => prev.filter(r => r.id !== id))
      else setRejected(prev => prev.filter(r => r.id !== id))
    } catch (err: any) {
      setErrorMsg(err.message || 'Error deleting resource')
    } finally { setDeleting(null) }
  }

  const statusBadge = (s: string) => (
    <span style={{
      padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
      background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : '#fee2e2',
      color: s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : '#dc2626',
    }}>{s}</span>
  )

  function ResourceRow({ r, group }: { r: Resource; group: 'pending' | 'approved' | 'rejected' }) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 120px 180px', gap: 12, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{r.title}</div>
          {r.reviewer_notes && group === 'rejected' && (
            <div style={{ marginTop: 4, fontSize: 12, color: '#dc2626', background: '#fef2f2', padding: '4px 8px', borderRadius: 6 }}>
              💬 {r.reviewer_notes}
            </div>
          )}
        </div>
        <div style={{ fontSize: 13, color: '#64748b' }}>{r.subjects?.name || '—'}</div>
        <div style={{ fontSize: 12, color: '#94a3b8' }}>{formatDate(r.created_at)}</div>
        <div>
          {group === 'pending' && <span style={{ fontSize: 12, color: '#64748b' }}>⏳ Waiting…</span>}
          {group === 'approved' && <span style={{ fontSize: 13, color: '#16a34a', fontWeight: 600 }}>Live ✅</span>}
          {group === 'rejected' && statusBadge('rejected')}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(group === 'pending' || group === 'rejected') && (
            <Link
              href={`/admin/resources/${r.id}/edit`}
              style={{ padding: '5px 10px', background: '#dbeafe', color: '#2563eb', fontWeight: 600, fontSize: 12, borderRadius: 7, textDecoration: 'none' }}
            >
              {group === 'rejected' ? 'Resubmit' : 'Edit'}
            </Link>
          )}
          {(group === 'pending' || group === 'rejected') && (
            <button
              onClick={() => handleDelete(r.id, r.title, group)}
              disabled={deleting === r.id}
              style={{ padding: '5px 10px', background: '#fee2e2', color: '#dc2626', fontWeight: 600, fontSize: 12, border: 'none', borderRadius: 7, cursor: deleting === r.id ? 'not-allowed' : 'pointer', opacity: deleting === r.id ? 0.6 : 1 }}
            >
              {deleting === r.id ? '…' : 'Delete'}
            </button>
          )}
        </div>
      </div>
    )
  }

  function Section({ title, items, group, emptyMsg }: { title: string; items: Resource[]; group: 'pending' | 'approved' | 'rejected'; emptyMsg: string }) {
    return (
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>{title}</h2>
          <span style={{ padding: '2px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, background: '#f1f5f9', color: '#64748b' }}>{items.length}</span>
        </div>
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 120px 180px', gap: 12, padding: '12px 20px', background: '#f8fafc', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as const }}>
            <span>Title</span><span>Subject</span><span>Date</span><span>Status</span><span>Actions</span>
          </div>
          {items.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>{emptyMsg}</div>
          ) : items.map(r => <ResourceRow key={r.id} r={r} group={group} />)}
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {errorMsg && (
        <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 10, fontSize: 14, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
          {errorMsg}
        </div>
      )}
      <Section title="⏳ Pending Approval" items={pending} group="pending" emptyMsg="No pending submissions." />
      <Section title="✅ Approved" items={approved} group="approved" emptyMsg="No approved resources yet." />
      <Section title="❌ Rejected" items={rejected} group="rejected" emptyMsg="No rejected submissions." />
    </div>
  )
}
