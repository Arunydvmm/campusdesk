'use client'
import { useState } from 'react'
import Link from 'next/link'
import { storageBackend } from '@/lib/utils'
import { formatDate } from '@/lib/datetime'

interface Resource {
  id: string; title: string; status: string; created_at: string
  file_url?: string | null
  storage_backend?: string | null
  subjects: { name: string } | null
  resource_types: { name: string } | null
  reviewer_notes?: string | null
}

function storageBadge(r: Resource) {
  const backend = storageBackend(r.storage_backend, r.file_url)
  return backend === 'drive'
    ? { label: '☁️ Google Drive', bg: '#eff6ff', color: '#2563eb' }
    : backend === 'r2'
      ? { label: '🪣 Cloudflare R2', bg: '#f0f9ff', color: '#0284c7' }
      : backend === 'b2'
        ? { label: '📦 Backblaze B2', bg: '#fdf4ff', color: '#a21caf' }
        : backend === 'supabase'
        ? { label: '🗄️ Supabase', bg: '#f1f5f9', color: '#475569' }
        : { label: '📄 File', bg: '#f8fafc', color: '#94a3b8' }
}

const statusBadge = (s: string) => ({
  style: {
    padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
    background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#f1f5f9',
    color:      s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#64748b',
  } as React.CSSProperties,
  label: s === 'approved' ? '✅ Approved' : s === 'pending' ? '⏳ Pending' : s === 'rejected' ? '❌ Rejected' : s,
})

export default function ResourceList({ resources: initialResources, statusFilter }: { resources: Resource[]; statusFilter: string }) {
  const [resources, setResources] = useState<Resource[]>(initialResources)
  const [deleting, setDeleting]   = useState<string | null>(null)
  const [errorMsg, setErrorMsg]   = useState<string | null>(null)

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
      setErrorMsg(err.message)
    } finally { setDeleting(null) }
  }

  if (filtered.length === 0) {
    return (
      <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📂</div>
        <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: 8 }}>
          {statusFilter && statusFilter !== 'all' ? `No ${statusFilter} resources` : 'No resources yet'}
        </div>
        <Link href="/admin/resources/upload" style={{ display: 'inline-block', marginTop: 12, padding: '10px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', borderRadius: 10, fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
          + Upload Resource
        </Link>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {errorMsg && (
        <div style={{ padding: '12px 16px', borderRadius: 10, fontSize: 14, background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
          ❌ {errorMsg}
        </div>
      )}

      {filtered.map(r => {
        const badge = statusBadge(r.status)
        const canEdit   = true // admins can edit at any time, including after publish
        const canDelete = r.status === 'pending' || r.status === 'rejected'
        const isLive    = r.status === 'approved'

        return (
          <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '18px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' as any }}>
            {/* Status indicator bar */}
            <div style={{ width: 4, minHeight: 60, borderRadius: 4, flexShrink: 0, background: isLive ? '#16a34a' : r.status === 'pending' ? '#ca8a04' : r.status === 'rejected' ? '#dc2626' : '#94a3b8' }} />

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' as any, marginBottom: 6 }}>
                <span style={badge.style}>{badge.label}</span>
                {(() => { const sb = storageBadge(r); return (
                  <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: sb.bg, color: sb.color }}>
                    {sb.label}
                  </span>
                ) })()}
                {r.resource_types?.name && (
                  <span style={{ fontSize: 11, color: '#6366f1', fontWeight: 600, background: '#eef2ff', padding: '3px 8px', borderRadius: 6 }}>
                    {r.resource_types.name}
                  </span>
                )}
              </div>

              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15, marginBottom: 4 }}>{r.title}</div>

              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                {r.subjects?.name && <span>{r.subjects.name} · </span>}
                {formatDate(r.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}
              </div>

              {/* Rejection reason */}
              {r.status === 'rejected' && r.reviewer_notes && (
                <div style={{ marginTop: 10, padding: '10px 14px', background: '#fef2f2', borderRadius: 8, fontSize: 13, color: '#dc2626', border: '1px solid #fecaca' }}>
                  <strong>Rejection reason:</strong> {r.reviewer_notes}
                </div>
              )}

              {/* Approved info */}
              {isLive && (
                <div style={{ marginTop: 8, fontSize: 13, color: '#16a34a', fontWeight: 500 }}>
                  🌐 This resource is live and visible to students.
                </div>
              )}

              {/* Pending info */}
              {r.status === 'pending' && (
                <div style={{ marginTop: 8, fontSize: 13, color: '#ca8a04', fontWeight: 500 }}>
                  ⏳ Waiting for Super Admin review.
                </div>
              )}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' as any, alignItems: 'center' }}>
              {isLive && (
                <Link href={`/resources/${r.id}`} target="_blank"
                  style={{ padding: '7px 14px', background: '#dcfce7', color: '#16a34a', fontWeight: 700, fontSize: 12, borderRadius: 8, textDecoration: 'none' }}>
                  👁 View Live
                </Link>
              )}
              {canEdit && (
                <Link href={`/admin/resources/${r.id}/edit`}
                  style={{ padding: '7px 14px', background: '#dbeafe', color: '#2563eb', fontWeight: 700, fontSize: 12, borderRadius: 8, textDecoration: 'none' }}>
                  ✏️ Edit
                </Link>
              )}
              {canDelete && (
                <button onClick={() => handleDelete(r.id, r.title)} disabled={deleting === r.id}
                  style={{ padding: '7px 14px', background: '#fee2e2', color: '#dc2626', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: deleting === r.id ? 'not-allowed' : 'pointer', opacity: deleting === r.id ? 0.6 : 1 }}>
                  {deleting === r.id ? '…' : '🗑 Delete'}
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
