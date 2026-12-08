'use client'
import { useState } from 'react'
import Link from 'next/link'
import { storageBackend } from '@/lib/utils'
import { formatDate } from '@/lib/datetime'

interface Resource {
  id: string; title: string; description?: string | null; year?: number | null
  tags?: string[] | null; status: string; is_published: boolean
  created_at: string; file_url: string; storage_backend?: string | null; file_size?: number | null
  subject_id?: string | null; semester_id?: string | null; course_id?: string | null
  course?: { name: string; code: string } | null
  semester?: { name: string; semester_number: number } | null
  subject?: { name: string; code: string } | null
  resource_types: { name: string } | null
  profiles: { full_name: string; email: string } | null
}

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

function EditResourceModal({ resource, onClose, onSaved }: { resource: Resource; onClose: () => void; onSaved: (r: Resource) => void }) {
  const [form, setForm] = useState({
    title: resource.title || '',
    description: resource.description || '',
    year: resource.year ? String(resource.year) : '',
    tags: (resource.tags || []).join(', '),
  })
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('title', form.title)
      fd.append('description', form.description)
      fd.append('year', form.year)
      fd.append('tags', form.tags)
      if (file) fd.append('file', file)
      const res = await fetch(`/api/superadmin/resources/${resource.id}`, { method: 'PATCH', body: fd })
      const json = await res.json()
      if (!res.ok) { setError(json.error || 'Save failed'); setLoading(false); return }
      onSaved({ ...resource, title: form.title, description: form.description || null, year: form.year ? parseInt(form.year) : null, tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : null })
      onClose()
    } catch (e: any) {
      setError(e.message); setLoading(false)
    }
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <h2 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>✏️ Edit Resource</h2>
        <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 20px' }}>Changes apply immediately — status and publish state are preserved.</p>
        {error && <div style={{ padding: '10px 14px', borderRadius: 10, marginBottom: 14, fontSize: 13, background: '#fef2f2', color: '#dc2626' }}>❌ {error}</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={lbl}>Title</label>
            <input style={inp} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label style={lbl}>Description</label>
            <textarea style={{ ...inp, resize: 'vertical' }} rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={lbl}>Year</label>
              <input style={inp} type="number" placeholder="e.g. 2024" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} />
            </div>
            <div>
              <label style={lbl}>Tags (comma separated)</label>
              <input style={inp} placeholder="syllabus, sem-1" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} />
            </div>
          </div>
          <div>
            <label style={lbl}>Replace PDF (optional)</label>
            <input type="file" accept="application/pdf" onChange={e => setFile(e.target.files?.[0] || null)} style={{ fontSize: 13 }} />
            {file && <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</div>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
          <button type="button" onClick={onClose} style={{ flex: 1, padding: 12, background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
          <button type="button" onClick={save} disabled={loading || !form.title.trim()} style={{ flex: 1, padding: 12, background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: loading ? 'wait' : 'pointer', opacity: loading || !form.title.trim() ? 0.7 : 1 }}>
            {loading ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  )
}

const statusBadge = (s: string, pub: boolean) => ({
  style: {
    padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700,
    background: s === 'approved' ? '#dcfce7' : s === 'pending' ? '#fef9c3' : s === 'rejected' ? '#fee2e2' : '#f1f5f9',
    color: s === 'approved' ? '#16a34a' : s === 'pending' ? '#ca8a04' : s === 'rejected' ? '#dc2626' : '#64748b',
  } as React.CSSProperties,
  label: s === 'approved' ? (pub ? '✅ Live' : '✅ Approved') : s === 'pending' ? '⏳ Pending' : s === 'rejected' ? '❌ Rejected' : s,
})

export default function SuperAdminResourcesClient({ resources: initial, counts, initialStatus, courses = [], semesters = [], subjects = [] }: {
  resources: Resource[]; counts: any; initialStatus: string
  courses?: any[]; semesters?: any[]; subjects?: any[]
}) {
  const [resources, setResources] = useState<Resource[]>(initial)
  const [activeTab, setActiveTab] = useState(initialStatus)
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [semFilter, setSemFilter] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const [editing, setEditing] = useState<Resource | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  const semOptions = semesters.filter(s => !courseFilter || s.course_id === courseFilter)
  const subOptions = subjects.filter(s => !semFilter || s.semester_id === semFilter)

  const filtered = resources.filter(r => {
    const matchTab = activeTab === 'all' || r.status === activeTab
    const matchSearch = !search || r.title.toLowerCase().includes(search.toLowerCase()) ||
      (r.profiles?.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (r.profiles?.email || '').toLowerCase().includes(search.toLowerCase())
    const matchCourse = !courseFilter || r.course_id === courseFilter
    const matchSem = !semFilter || r.semester_id === semFilter
    const matchSub = !subjectFilter || r.subject_id === subjectFilter
    return matchTab && matchSearch && matchCourse && matchSem && matchSub
  })

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Permanently delete "${title}"?`)) return
    setDeleting(id); setMsg(null)
    try {
      const res = await fetch(`/api/admin/resources/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Delete failed', ok: false }); return }
      setResources(prev => prev.filter(r => r.id !== id))
      setMsg({ text: '✅ Resource deleted', ok: true })
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setDeleting(null) }
  }

  async function handleTogglePublish(r: Resource) {
    try {
      const res = await fetch(`/api/superadmin/resources/${r.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_published: !r.is_published }),
      })
      if (res.ok) {
        setResources(prev => prev.map(x => x.id === r.id ? { ...x, is_published: !x.is_published } : x))
        setMsg({ text: `✅ Resource ${!r.is_published ? 'published' : 'unpublished'}`, ok: true })
      }
    } catch {}
  }

  const tabs = [
    { label: `All (${counts.all})`,         value: 'all' },
    { label: `Pending (${counts.pending})`,  value: 'pending' },
    { label: `Approved (${counts.approved})`, value: 'approved' },
    { label: `Rejected (${counts.rejected})`, value: 'rejected' },
  ]

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {editing && (
        <EditResourceModal
          resource={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            setResources(prev => prev.map(x => x.id === updated.id ? { ...x, ...updated } : x))
            setMsg({ text: '✅ Resource updated', ok: true })
          }}
        />
      )}
      {msg && (
        <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.text}
        </div>
      )}

      {/* Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {tabs.map(t => (
            <button key={t.value} onClick={() => setActiveTab(t.value)} type="button"
              style={{ padding: '8px 16px', borderRadius: 10, fontWeight: 700, fontSize: 13, border: 'none', cursor: 'pointer',
                background: activeTab === t.value ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#f1f5f9',
                color: activeTab === t.value ? '#fff' : '#475569' }}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as any }}>
          <select value={courseFilter} onChange={e => { setCourseFilter(e.target.value); setSemFilter(''); setSubjectFilter('') }}
            style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
          </select>
          <select value={semFilter} onChange={e => { setSemFilter(e.target.value); setSubjectFilter('') }}
            style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">All Semesters</option>
            {semOptions.map(s => <option key={s.id} value={s.id}>Sem {s.semester_number}{s.name ? ` — ${s.name}` : ''}</option>)}
          </select>
          <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}
            style={{ padding: '9px 12px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 13, outline: 'none', background: '#fff' }}>
            <option value="">All Subjects</option>
            {subOptions.map(s => <option key={s.id} value={s.id}>{s.name}{s.code ? ` (${s.code})` : ''}</option>)}
          </select>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by title or admin..."
            style={{ padding: '9px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', width: 220 }} />
        </div>
      </div>

      {/* Resources */}
      {filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📂</div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>No resources found</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(r => {
            const badge = statusBadge(r.status, r.is_published)
            return (
              <div key={r.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '16px 20px', boxShadow: '0 2px 6px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' as any }}>
                {/* Status bar */}
                <div style={{ width: 4, height: 48, borderRadius: 4, flexShrink: 0, background: r.status === 'approved' ? '#16a34a' : r.status === 'pending' ? '#ca8a04' : '#dc2626' }} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={badge.style}>{badge.label}</span>
                    {(() => { const be = storageBackend(r.storage_backend, r.file_url); return be !== 'unknown' && (
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 6,
                        background: be === 'drive' ? '#eff6ff' : be === 'r2' ? '#f0f9ff' : be === 'b2' ? '#fdf4ff' : '#f1f5f9',
                        color: be === 'drive' ? '#2563eb' : be === 'r2' ? '#0284c7' : be === 'b2' ? '#a21caf' : '#475569',
                      }}>
                        {be === 'drive' ? '☁️ Drive' : be === 'r2' ? '🪣 R2' : be === 'b2' ? '📦 B2' : '🗄️ Supabase'}
                      </span>
                    ) })()}
                    {r.resource_types?.name && (
                      <span style={{ fontSize: 11, color: '#6366f1', background: '#eef2ff', padding: '3px 8px', borderRadius: 6, fontWeight: 600 }}>
                        {r.resource_types.name}
                      </span>
                    )}
                  </div>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{r.title}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                    {r.course?.code && <span>{r.course.code} · </span>}
                    {r.semester?.semester_number != null && <span>Sem {r.semester.semester_number} · </span>}
                    {r.subject?.name && <span>{r.subject.name} · </span>}
                    <span>By {r.profiles?.full_name || r.profiles?.email || 'Unknown'}</span>
                    <span> · {formatDate(r.created_at)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' as any }}>
                  {/* View */}
                  {r.file_url && !r.file_url.startsWith('pending-') && (
                    <a href={`/api/resources/${r.id}/download`} target="_blank" rel="noopener noreferrer"
                      style={{ padding: '7px 12px', background: '#eff6ff', color: '#3b82f6', fontWeight: 700, fontSize: 12, borderRadius: 8, textDecoration: 'none' }}>
                      👁 View
                    </a>
                  )}
                  {/* View live on site */}
                  {r.status === 'approved' && (
                    <Link href={`/resources/${r.id}`} target="_blank"
                      style={{ padding: '7px 12px', background: '#dcfce7', color: '#16a34a', fontWeight: 700, fontSize: 12, borderRadius: 8, textDecoration: 'none' }}>
                      🌐 Live
                    </Link>
                  )}
                  {/* Edit — available for every status, including published */}
                  <button type="button" onClick={() => setEditing(r)}
                    style={{ padding: '7px 12px', background: '#f5f3ff', color: '#7c3aed', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                    ✏️ Edit
                  </button>
                  {/* Toggle publish */}
                  {r.status === 'approved' && (
                    <button type="button" onClick={() => handleTogglePublish(r)}
                      style={{ padding: '7px 12px', background: r.is_published ? '#fef9c3' : '#f0fdf4', color: r.is_published ? '#ca8a04' : '#16a34a', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: 'pointer' }}>
                      {r.is_published ? '📴 Unpublish' : '📢 Publish'}
                    </button>
                  )}
                  {/* Review pending */}
                  {r.status === 'pending' && (
                    <Link href={`/superadmin/approvals/${r.id}`}
                      style={{ padding: '7px 12px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 12, borderRadius: 8, textDecoration: 'none' }}>
                      ✅ Review
                    </Link>
                  )}
                  {/* Delete */}
                  <button type="button" onClick={() => handleDelete(r.id, r.title)} disabled={deleting === r.id}
                    style={{ padding: '7px 12px', background: '#fee2e2', color: '#dc2626', fontWeight: 700, fontSize: 12, border: 'none', borderRadius: 8, cursor: deleting === r.id ? 'not-allowed' : 'pointer', opacity: deleting === r.id ? 0.6 : 1 }}>
                    {deleting === r.id ? '…' : '🗑 Delete'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
