'use client'
import { useState } from 'react'

interface Semester {
  id: string; course_id: string; semester_number: number
  name: string; short_name: string; is_active: boolean
}

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

// Standalone modal - outside parent to prevent focus loss
function SemesterModal({ title, form, setForm, onSubmit, onClose, loading, maxSem }: {
  title: string; form: any; setForm: (f: any) => void
  onSubmit: (e: React.FormEvent) => void; onClose: () => void
  loading: boolean; maxSem: number
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: '#fff', borderRadius: 16, padding: 32, width: '100%', maxWidth: 440, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>{title}</h2>
        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={lbl}>Semester Number *</label>
            <input style={inp} type="number" min="1" max={maxSem * 2}
              value={form.semester_number}
              onChange={e => {
                const n = e.target.value
                setForm({ ...form, semester_number: n, name: `Semester ${n}`, short_name: `Sem ${n}` })
              }}
              required autoFocus placeholder="e.g. 1" />
          </div>
          <div>
            <label style={lbl}>Name</label>
            <input style={inp} value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Semester 1" />
          </div>
          <div>
            <label style={lbl}>Short Name</label>
            <input style={inp} value={form.short_name}
              onChange={e => setForm({ ...form, short_name: e.target.value })}
              placeholder="e.g. Sem 1" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" id="sem-active" checked={form.is_active}
              onChange={e => setForm({ ...form, is_active: e.target.checked })}
              style={{ width: 16, height: 16, cursor: 'pointer' }} />
            <label htmlFor="sem-active" style={{ fontSize: 14, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>Active</label>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="submit" disabled={loading}
              style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Saving…' : title}
            </button>
            <button type="button" onClick={onClose}
              style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const EMPTY = { semester_number: '', name: '', short_name: '', is_active: true }

export default function SemesterManager({ courseId, courseDuration, initialSemesters }: {
  courseId: string; courseDuration: number; initialSemesters: Semester[]
}) {
  const [semesters, setSemesters] = useState<Semester[]>(initialSemesters)
  const [showAdd, setShowAdd] = useState(false)
  const [editSem, setEditSem] = useState<Semester | null>(null)
  const [addForm, setAddForm] = useState({ ...EMPTY })
  const [editForm, setEditForm] = useState({ ...EMPTY })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!addForm.semester_number) { setMsg({ text: 'Semester number required', ok: false }); return }
    setLoading(true); setMsg(null)
    try {
      const res = await fetch('/api/superadmin/semesters', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_id: courseId, ...addForm, semester_number: parseInt(addForm.semester_number as string) }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed', ok: false }); return }
      setSemesters(prev => [...prev, json].sort((a, b) => a.semester_number - b.semester_number))
      setShowAdd(false)
      setAddForm({ ...EMPTY })
      setMsg({ text: '✅ Semester created!', ok: true })
    } catch (err: any) { setMsg({ text: err.message, ok: false }) }
    finally { setLoading(false) }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editSem) return
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/superadmin/semesters/${editSem.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editForm, semester_number: parseInt(editForm.semester_number as string) }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed', ok: false }); return }
      setSemesters(prev => prev.map(s => s.id === editSem.id ? json : s).sort((a, b) => a.semester_number - b.semester_number))
      setEditSem(null)
      setMsg({ text: '✅ Semester updated!', ok: true })
    } catch (err: any) { setMsg({ text: err.message, ok: false }) }
    finally { setLoading(false) }
  }

  async function handleToggle(sem: Semester) {
    setLoading(true)
    try {
      const res = await fetch(`/api/superadmin/semesters/${sem.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !sem.is_active }),
      })
      if (res.ok) setSemesters(prev => prev.map(s => s.id === sem.id ? { ...s, is_active: !s.is_active } : s))
    } catch {}
    finally { setLoading(false) }
  }

  async function bulkCreate() {
    setLoading(true); setMsg(null)
    const total = courseDuration * 2 // 2 semesters per year
    const existing = new Set(semesters.map(s => s.semester_number))
    let created = 0
    for (let i = 1; i <= total; i++) {
      if (existing.has(i)) continue
      try {
        const res = await fetch('/api/superadmin/semesters', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ course_id: courseId, semester_number: i, name: `Semester ${i}`, short_name: `Sem ${i}`, is_active: true }),
        })
        if (res.ok) { const json = await res.json(); setSemesters(prev => [...prev, json].sort((a, b) => a.semester_number - b.semester_number)); created++ }
      } catch {}
    }
    setLoading(false)
    setMsg({ text: `✅ Created ${created} semester${created !== 1 ? 's' : ''}`, ok: true })
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {showAdd && <SemesterModal title="+ Add Semester" form={addForm} setForm={setAddForm} onSubmit={handleAdd} onClose={() => setShowAdd(false)} loading={loading} maxSem={courseDuration} />}
      {editSem && <SemesterModal title="Edit Semester" form={editForm} setForm={setEditForm} onSubmit={handleEdit} onClose={() => setEditSem(null)} loading={loading} maxSem={courseDuration} />}

      {msg && !showAdd && !editSem && (
        <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.text}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' as any }}>
        <button onClick={() => { setShowAdd(true); setMsg(null) }}
          style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
          + Add Semester
        </button>
        {semesters.length < courseDuration * 2 && (
          <button onClick={bulkCreate} disabled={loading}
            style={{ padding: '10px 20px', background: '#f0fdf4', color: '#16a34a', fontWeight: 700, fontSize: 14, border: '1px solid #bbf7d0', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer' }}>
            🪄 Auto-Create All {courseDuration * 2} Semesters
          </button>
        )}
        <span style={{ padding: '10px 0', fontSize: 13, color: '#64748b', alignSelf: 'center' }}>
          {semesters.length} of {courseDuration * 2} semesters created
        </span>
      </div>

      {semesters.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 48, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
          <h3 style={{ color: '#0f172a', margin: '0 0 8px' }}>No semesters yet</h3>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 20 }}>
            Click "Auto-Create All Semesters" to generate all {courseDuration * 2} semesters at once.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 16 }}>
          {semesters.map(s => (
            <div key={s.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
              <div style={{ background: s.is_active ? 'linear-gradient(135deg,#2563eb,#4f46e5)' : '#94a3b8', padding: '20px', textAlign: 'center', color: '#fff' }}>
                <div style={{ fontSize: 28, fontWeight: 900 }}>Sem {s.semester_number}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 }}>{s.name}</div>
              </div>
              <div style={{ padding: '14px 16px', display: 'flex', gap: 8 }}>
                <button onClick={() => { setEditSem(s); setEditForm({ semester_number: String(s.semester_number), name: s.name, short_name: s.short_name || '', is_active: s.is_active }) }}
                  style={{ flex: 1, padding: '7px', background: '#eff6ff', color: '#3b82f6', fontWeight: 600, fontSize: 12, border: 'none', borderRadius: 7, cursor: 'pointer' }}>
                  Edit
                </button>
                <button onClick={() => handleToggle(s)} disabled={loading}
                  style={{ flex: 1, padding: '7px', background: s.is_active ? '#fee2e2' : '#dcfce7', color: s.is_active ? '#dc2626' : '#16a34a', fontWeight: 600, fontSize: 12, border: 'none', borderRadius: 7, cursor: 'pointer' }}>
                  {s.is_active ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
