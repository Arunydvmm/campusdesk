'use client'
import { useState } from 'react'
import Link from 'next/link'

interface Resource {
  id: string
  title: string
  status: string
  created_at: string
  subjects: { name: string } | null
  resource_types: { name: string } | null
}

interface Props {
  resources: Resource[]
  statusFilter: string
}

const statusStyle = (s: string): React.CSSProperties => ({
  padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
  background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#f1f5f9',
  color: s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#64748b',
})

export default function ResourceList({ resources: initialResources, statusFilter }: Props) {
  const [resources, setResources] = useState<Resource[]>(initialResources)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const filtered = statusFilter && statusFilter !== 'all'
    ? resources.filter(r => r.status === statusFilter)
    : resources

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return
    setDeleting(id); setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/resources/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) { setErrorMsg(json.error || 'Failed to delete'); return }
      setResources(prev => prev.filter(r => r.id !== id))
    } catch (err: any) {
      setErrorMsg(err.message || 'Error deleting resource')
    } finally { setDeleting(null) }
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {errorMsg && (
        <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 10, fontSize: 14, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
          {errorMsg}
        </div>
      )}

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 100px 160px', gap: 12, padding: '14px 20px', background: '#f8fafc', fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' as const }}>
          <span>Title</span><span>Subject</span><span>Date</span><span>Status</span><span>Actions</span>
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
            <div style={{ fontWeight: 600 }}>No resources {statusFilter && statusFilter !== 'all' ? `with status "${statusFilter}"` : ''}</div>
            <Link href="/admin/resources/upload" style={{ display: 'inline-block', marginTop: 16, padding: '10px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
              Upload First Resource
            </Link>
          </div>
        ) : filtered.map(r => {
          const canEdit = r.status === 'pending' || r.status === 'rejected'
          const canDelete = r.status === 'pending' || r.status === 'rejected'
          return (
            <div key={r.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 100px 160px', gap: 12, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
              <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{r.title}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{r.subjects?.name || '—'}</div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>{new Date(r.created_at).toLocaleDateString('en-IN')}</div>
              <div><span style={statusStyle(r.status)}>{r.status}</span></div>
              <div style={{ display: 'flex', gap: 6 }}>
                {canEdit && (
                  <Link href={`/admin/resources/${r.id}/edit`} style={{ padding: '5px 10px', background: '#dbeafe', color: '#2563eb', fontWeight: 600, fontSize: 12, borderRadius: 7, textDecoration: 'none' }}>
                    Edit
                  </Link>
                )}
                {canDelete && (
                  <button
                    onClick={() => handleDelete(r.id, r.title)}
                    disabled={deleting === r.id}
                    style={{ padding: '5px 10px', background: '#fee2e2', color: '#dc2626', fontWeight: 600, fontSize: 12, border: 'none', borderRadius: 7, cursor: deleting === r.id ? 'not-allowed' : 'pointer', opacity: deleting === r.id ? 0.6 : 1 }}
                  >
                    {deleting === r.id ? '…' : 'Delete'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
