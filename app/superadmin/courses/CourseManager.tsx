'use client'
import { useState } from 'react'

interface University { id: string; name: string; short_name: string }
interface Course {
  id: string
  name: string
  short_name: string
  code: string
  duration_years: number
  is_active: boolean
  university_id: string
  universities: { id: string; name: string; short_name: string } | null
}

interface Props {
  courses: Course[]
  universities: University[]
}

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

export default function CourseManager({ courses: initialCourses, universities }: Props) {
  const [courses, setCourses] = useState<Course[]>(initialCourses)
  const [showAdd, setShowAdd] = useState(false)
  const [editCourse, setEditCourse] = useState<Course | null>(null)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  const [addForm, setAddForm] = useState({ name: '', code: '', short_name: '', university_id: '', duration_years: '' })
  const [editForm, setEditForm] = useState({ name: '', code: '', short_name: '', university_id: '', duration_years: '' })

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!addForm.name.trim() || !addForm.university_id) {
      setMsg({ text: 'Name and University are required.', ok: false }); return
    }
    setLoading(true); setMsg(null)
    try {
      const res = await fetch('/api/superadmin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addForm.name.trim(),
          code: addForm.code.trim() || null,
          short_name: addForm.short_name.trim() || null,
          university_id: addForm.university_id,
          duration_years: addForm.duration_years ? parseInt(addForm.duration_years) : null,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to create course', ok: false }); return }
      setCourses(prev => [json, ...prev])
      setShowAdd(false)
      setAddForm({ name: '', code: '', short_name: '', university_id: '', duration_years: '' })
      setMsg({ text: '✅ Course created!', ok: true })
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  function openEdit(c: Course) {
    setEditCourse(c)
    setEditForm({
      name: c.name, code: c.code || '', short_name: c.short_name || '',
      university_id: c.university_id, duration_years: c.duration_years ? String(c.duration_years) : '',
    })
    setMsg(null)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editCourse) return
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/superadmin/courses/${editCourse.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name.trim(),
          code: editForm.code.trim() || null,
          short_name: editForm.short_name.trim() || null,
          university_id: editForm.university_id,
          duration_years: editForm.duration_years ? parseInt(editForm.duration_years) : null,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to update course', ok: false }); return }
      setCourses(prev => prev.map(c => c.id === editCourse.id ? { ...c, ...json } : c))
      setEditCourse(null)
      setMsg({ text: '✅ Course updated!', ok: true })
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  async function handleToggle(course: Course) {
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/superadmin/courses/${course.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !course.is_active }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed', ok: false }); return }
      setCourses(prev => prev.map(c => c.id === course.id ? { ...c, is_active: !c.is_active } : c))
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  const overlayStyle: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
  }
  const modalStyle: React.CSSProperties = {
    background: '#fff', borderRadius: 16, padding: 32, width: '100%', maxWidth: 480,
    maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  }

  function AddModal() {
    return (
      <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
        <div style={modalStyle}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>+ Add Course</h2>
          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lbl}>Name *</label>
              <input style={inp} value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Bachelor of Computer Applications" />
            </div>
            <div>
              <label style={lbl}>Short Name</label>
              <input style={inp} value={addForm.short_name} onChange={e => setAddForm(f => ({ ...f, short_name: e.target.value }))} placeholder="e.g. BCA" />
            </div>
            <div>
              <label style={lbl}>Code</label>
              <input style={inp} value={addForm.code} onChange={e => setAddForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. BCA" />
            </div>
            <div>
              <label style={lbl}>University *</label>
              <select style={inp} value={addForm.university_id} onChange={e => setAddForm(f => ({ ...f, university_id: e.target.value }))} required>
                <option value="">Select university…</option>
                {universities.map(u => <option key={u.id} value={u.id}>{u.name} {u.short_name ? `(${u.short_name})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Duration (years)</label>
              <input style={inp} type="number" min="1" max="10" value={addForm.duration_years} onChange={e => setAddForm(f => ({ ...f, duration_years: e.target.value }))} placeholder="e.g. 3" />
            </div>
            {msg && <div style={{ padding: '10px 14px', borderRadius: 8, fontSize: 13, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626' }}>{msg.text}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="submit" disabled={loading} style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Creating…' : 'Create Course'}
              </button>
              <button type="button" onClick={() => setShowAdd(false)} style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, border: 'none', borderRadius: 10, cursor: 'pointer' }}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  function EditModal() {
    if (!editCourse) return null
    return (
      <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setEditCourse(null) }}>
        <div style={modalStyle}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>Edit Course</h2>
          <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lbl}>Name *</label>
              <input style={inp} value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div>
              <label style={lbl}>Short Name</label>
              <input style={inp} value={editForm.short_name} onChange={e => setEditForm(f => ({ ...f, short_name: e.target.value }))} />
            </div>
            <div>
              <label style={lbl}>Code</label>
              <input style={inp} value={editForm.code} onChange={e => setEditForm(f => ({ ...f, code: e.target.value }))} />
            </div>
            <div>
              <label style={lbl}>University *</label>
              <select style={inp} value={editForm.university_id} onChange={e => setEditForm(f => ({ ...f, university_id: e.target.value }))} required>
                <option value="">Select university…</option>
                {universities.map(u => <option key={u.id} value={u.id}>{u.name} {u.short_name ? `(${u.short_name})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Duration (years)</label>
              <input style={inp} type="number" min="1" max="10" value={editForm.duration_years} onChange={e => setEditForm(f => ({ ...f, duration_years: e.target.value }))} />
            </div>
            {msg && <div style={{ padding: '10px 14px', borderRadius: 8, fontSize: 13, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626' }}>{msg.text}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="submit" disabled={loading} style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
              <button type="button" onClick={() => setEditCourse(null)} style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, border: 'none', borderRadius: 10, cursor: 'pointer' }}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {showAdd && <AddModal />}
      {editCourse && <EditModal />}

      {msg && !showAdd && !editCourse && (
        <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>{msg.text}</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <span style={{ fontSize: 13, color: '#64748b' }}>{courses.length} courses</span>
        <button onClick={() => { setShowAdd(true); setMsg(null) }} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
          + Add Course
        </button>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 80px 80px 220px', gap: 10, padding: '12px 20px', background: '#f8fafc', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
          <span>Name</span><span>Code</span><span>University</span><span>Years</span><span>Status</span><span>Actions</span>
        </div>
        {courses.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>📚</div>
            <div style={{ fontWeight: 600 }}>No courses found</div>
          </div>
        ) : courses.map(c => (
          <div key={c.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1.5fr 80px 80px 220px', gap: 10, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{c.name}</div>
              {c.short_name && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{c.short_name}</div>}
            </div>
            <div style={{ fontSize: 13, color: '#475569' }}>{c.code || '—'}</div>
            <div style={{ fontSize: 13, color: '#475569' }}>{c.universities?.short_name || c.universities?.name || '—'}</div>
            <div style={{ fontSize: 13, color: '#475569', textAlign: 'center' }}>{c.duration_years ? `${c.duration_years}y` : '—'}</div>
            <div>
              <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: c.is_active ? '#dcfce7' : '#fee2e2', color: c.is_active ? '#16a34a' : '#dc2626' }}>
                {c.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as any }}>
              <a href={`/superadmin/courses/${c.id}/semesters`}
                style={{ padding: '5px 10px', background: '#eff6ff', color: '#3b82f6', fontWeight: 700, fontSize: 11, border: 'none', borderRadius: 7, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' }}>
                📋 Semesters
              </a>
              <button onClick={() => openEdit(c)} style={{ padding: '5px 10px', background: '#ede9fe', color: '#7c3aed', fontWeight: 600, fontSize: 11, border: 'none', borderRadius: 7, cursor: 'pointer' }}>Edit</button>
              <button onClick={() => handleToggle(c)} disabled={loading} style={{ padding: '5px 10px', background: c.is_active ? '#fee2e2' : '#dcfce7', color: c.is_active ? '#dc2626' : '#16a34a', fontWeight: 600, fontSize: 11, border: 'none', borderRadius: 7, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1 }}>
                {c.is_active ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
