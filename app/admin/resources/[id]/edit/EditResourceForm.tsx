'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface ResourceType { id: string; name: string }
interface Subject { id: string; name: string }

interface Props {
  resource: {
    id: string
    title: string
    description: string
    year: number | null
    tags: string[] | null
    resource_type_id: string
    subject_id: string
  }
  resourceTypes: ResourceType[]
  subjects: Subject[]
}

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

export default function EditResourceForm({ resource, resourceTypes, subjects }: Props) {
  const router = useRouter()
  const [form, setForm] = useState({
    title: resource.title || '',
    description: resource.description || '',
    year: resource.year ? String(resource.year) : '',
    tags: resource.tags ? resource.tags.join(', ') : '',
    resource_type_id: resource.resource_type_id || '',
    subject_id: resource.subject_id || '',
  })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title.trim()) {
      setMsg({ text: 'Title is required.', ok: false }); return
    }
    setLoading(true); setMsg(null)
    try {
      const tagsArray = form.tags
        ? form.tags.split(',').map(t => t.trim()).filter(Boolean)
        : []

      const res = await fetch(`/api/admin/resources/${resource.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim() || null,
          year: form.year ? parseInt(form.year) : null,
          tags: tagsArray,
          resource_type_id: form.resource_type_id || null,
          subject_id: form.subject_id || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setMsg({ text: json.error || 'Failed to update resource', ok: false }); return
      }
      setMsg({ text: '✅ Resource updated and set to pending review.', ok: true })
      setTimeout(() => router.push('/admin/resources'), 1500)
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {msg && (
        <div style={{ padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.text}
        </div>
      )}

      <div>
        <label style={lbl}>Title *</label>
        <input style={inp} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="Resource title" />
      </div>

      <div>
        <label style={lbl}>Description</label>
        <textarea style={{ ...inp, resize: 'vertical' }} rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div>
          <label style={lbl}>Year</label>
          <input style={inp} type="number" min="2000" max="2099" value={form.year} onChange={e => setForm(f => ({ ...f, year: e.target.value }))} placeholder="e.g. 2024" />
        </div>
        <div>
          <label style={lbl}>Tags (comma-separated)</label>
          <input style={inp} value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="e.g. exam, notes, 2024" />
        </div>
      </div>

      <div>
        <label style={lbl}>Resource Type</label>
        <select style={inp} value={form.resource_type_id} onChange={e => setForm(f => ({ ...f, resource_type_id: e.target.value }))}>
          <option value="">Select type…</option>
          {resourceTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>Subject</label>
        <select style={inp} value={form.subject_id} onChange={e => setForm(f => ({ ...f, subject_id: e.target.value }))}>
          <option value="">Select subject…</option>
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <div style={{ display: 'flex', gap: 12, paddingTop: 4 }}>
        <button
          type="submit"
          disabled={loading}
          style={{ flex: 1, padding: '12px 24px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}
        >
          {loading ? '⏳ Saving…' : '💾 Save Changes'}
        </button>
        <button
          type="button"
          onClick={() => router.push('/admin/resources')}
          style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer' }}
        >
          Cancel
        </button>
      </div>

      <p style={{ fontSize: 12, color: '#94a3b8', margin: 0 }}>
        Saving will reset the resource status to <strong>pending</strong> for re-review.
      </p>
    </form>
  )
}
