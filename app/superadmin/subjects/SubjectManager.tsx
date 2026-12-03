'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface University { id: string; name: string; short_name: string }
interface Course { id: string; name: string; code: string; university_id: string }
interface Semester { id: string; name: string; semester_number: number; course_id: string }
interface Subject {
  id: string
  name: string
  code: string
  credits: number
  description: string
  is_active: boolean
  university_id: string
  course_id: string
  semester_id: string
  universities: { id: string; name: string; short_name: string } | null
  courses: { id: string; name: string; code: string } | null
  semesters: { id: string; name: string; semester_number: number } | null
}

interface Props {
  subjects: Subject[]
  courses: Course[]
  semesters: Semester[]
}

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
const lbl: React.CSSProperties = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

export default function SubjectManager({ subjects: initialSubjects, courses, semesters }: Props) {
  const router = useRouter()
  const [subjects, setSubjects] = useState<Subject[]>(initialSubjects)
  const [showAdd, setShowAdd] = useState(false)
  const [editSubject, setEditSubject] = useState<Subject | null>(null)
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [filterCourse, setFilterCourse] = useState('')

  // Add form state
  const [addForm, setAddForm] = useState({
    name: '', code: '', credits: '', description: '', course_id: '', semester_id: '', is_active: true
  })
  const [editForm, setEditForm] = useState({
    name: '', code: '', credits: '', description: '', course_id: '', semester_id: '', is_active: true
  })

  const filteredSemesters = (courseId: string) => semesters.filter(s => s.course_id === courseId)
  const filteredSubjects = filterCourse ? subjects.filter(s => s.course_id === filterCourse) : subjects

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!addForm.name.trim() || !addForm.course_id || !addForm.semester_id) {
      setMsg({ text: 'Name, Course, and Semester are required.', ok: false }); return
    }
    setLoading(true); setMsg(null)
    try {
      const res = await fetch('/api/superadmin/subjects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: addForm.name.trim(),
          code: addForm.code.trim() || null,
          credits: addForm.credits ? parseInt(addForm.credits) : null,
          description: addForm.description.trim() || null,
          course_id: addForm.course_id,
          semester_id: addForm.semester_id,
          is_active: addForm.is_active,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to create subject', ok: false }); return }
      setSubjects(prev => [json, ...prev])
      setShowAdd(false)
      setAddForm({ name: '', code: '', credits: '', description: '', course_id: '', semester_id: '', is_active: true })
      setMsg({ text: '✅ Subject created!', ok: true })
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  function openEdit(s: Subject) {
    setEditSubject(s)
    setEditForm({
      name: s.name, code: s.code || '', credits: s.credits ? String(s.credits) : '',
      description: s.description || '', course_id: s.course_id, semester_id: s.semester_id,
      is_active: s.is_active,
    })
    setMsg(null)
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editSubject) return
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/superadmin/subjects/${editSubject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editForm.name.trim(),
          code: editForm.code.trim() || null,
          credits: editForm.credits ? parseInt(editForm.credits) : null,
          description: editForm.description.trim() || null,
          course_id: editForm.course_id,
          semester_id: editForm.semester_id,
          is_active: editForm.is_active,
        }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed to update subject', ok: false }); return }
      setSubjects(prev => prev.map(s => s.id === editSubject.id ? { ...s, ...json } : s))
      setEditSubject(null)
      setMsg({ text: '✅ Subject updated!', ok: true })
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  async function handleToggle(subject: Subject) {
    setLoading(true); setMsg(null)
    try {
      const res = await fetch(`/api/superadmin/subjects/${subject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !subject.is_active }),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Failed', ok: false }); return }
      setSubjects(prev => prev.map(s => s.id === subject.id ? { ...s, is_active: !s.is_active } : s))
    } catch (err: any) {
      setMsg({ text: err.message || 'Error', ok: false })
    } finally { setLoading(false) }
  }

  const overlayStyle: React.CSSProperties = {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 50,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
  }
  const modalStyle: React.CSSProperties = {
    background: '#fff', borderRadius: 16, padding: 32, width: '100%', maxWidth: 520,
    maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  }

  function AddModal() {
    return (
      <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setShowAdd(false) }}>
        <div style={modalStyle}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>+ Add Subject</h2>
          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lbl}>Name *</label>
              <input style={inp} value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Data Structures" />
            </div>
            <div>
              <label style={lbl}>Code</label>
              <input style={inp} value={addForm.code} onChange={e => setAddForm(f => ({ ...f, code: e.target.value }))} placeholder="e.g. CS301" />
            </div>
            <div>
              <label style={lbl}>Credits</label>
              <input style={inp} type="number" min="0" max="20" value={addForm.credits} onChange={e => setAddForm(f => ({ ...f, credits: e.target.value }))} placeholder="e.g. 4" />
            </div>
            <div>
              <label style={lbl}>Course *</label>
              <select style={inp} value={addForm.course_id} onChange={e => setAddForm(f => ({ ...f, course_id: e.target.value, semester_id: '' }))} required>
                <option value="">Select course…</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name} {c.code ? `(${c.code})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Semester *</label>
              <select style={inp} value={addForm.semester_id} onChange={e => setAddForm(f => ({ ...f, semester_id: e.target.value }))} required disabled={!addForm.course_id}>
                <option value="">Select semester…</option>
                {filteredSemesters(addForm.course_id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Description</label>
              <textarea style={{ ...inp, resize: 'vertical' }} rows={3} value={addForm.description} onChange={e => setAddForm(f => ({ ...f, description: e.target.value }))} placeholder="Optional description" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="add-active" checked={addForm.is_active} onChange={e => setAddForm(f => ({ ...f, is_active: e.target.checked }))} style={{ width: 16, height: 16 }} />
              <label htmlFor="add-active" style={{ fontSize: 14, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>Active</label>
            </div>
            {msg && <div style={{ padding: '10px 14px', borderRadius: 8, fontSize: 13, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626' }}>{msg.text}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="submit" disabled={loading} style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Creating…' : 'Create Subject'}
              </button>
              <button type="button" onClick={() => setShowAdd(false)} style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, border: 'none', borderRadius: 10, cursor: 'pointer' }}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  function EditModal() {
    if (!editSubject) return null
    return (
      <div style={overlayStyle} onClick={e => { if (e.target === e.currentTarget) setEditSubject(null) }}>
        <div style={modalStyle}>
          <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>Edit Subject</h2>
          <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lbl}>Name *</label>
              <input style={inp} value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} required />
            </div>
            <div>
              <label style={lbl}>Code</label>
              <input style={inp} value={editForm.code} onChange={e => setEditForm(f => ({ ...f, code: e.target.value }))} />
            </div>
            <div>
              <label style={lbl}>Credits</label>
              <input style={inp} type="number" min="0" max="20" value={editForm.credits} onChange={e => setEditForm(f => ({ ...f, credits: e.target.value }))} />
            </div>
            <div>
              <label style={lbl}>Course *</label>
              <select style={inp} value={editForm.course_id} onChange={e => setEditForm(f => ({ ...f, course_id: e.target.value, semester_id: '' }))} required>
                <option value="">Select course…</option>
                {courses.map(c => <option key={c.id} value={c.id}>{c.name} {c.code ? `(${c.code})` : ''}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Semester *</label>
              <select style={inp} value={editForm.semester_id} onChange={e => setEditForm(f => ({ ...f, semester_id: e.target.value }))} required disabled={!editForm.course_id}>
                <option value="">Select semester…</option>
                {filteredSemesters(editForm.course_id).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Description</label>
              <textarea style={{ ...inp, resize: 'vertical' }} rows={3} value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="edit-active" checked={editForm.is_active} onChange={e => setEditForm(f => ({ ...f, is_active: e.target.checked }))} style={{ width: 16, height: 16 }} />
              <label htmlFor="edit-active" style={{ fontSize: 14, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>Active</label>
            </div>
            {msg && <div style={{ padding: '10px 14px', borderRadius: 8, fontSize: 13, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626' }}>{msg.text}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button type="submit" disabled={loading} style={{ flex: 1, padding: '12px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
              <button type="button" onClick={() => setEditSubject(null)} style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, border: 'none', borderRadius: 10, cursor: 'pointer' }}>Cancel</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {showAdd && <AddModal />}
      {editSubject && <EditModal />}

      {msg && !showAdd && !editSubject && (
        <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>{msg.text}</div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            style={{ padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', background: '#fff', cursor: 'pointer' }}
            value={filterCourse}
            onChange={e => setFilterCourse(e.target.value)}
          >
            <option value="">All Courses</option>
            {courses.map(c => <option key={c.id} value={c.id}>{c.name} {c.code ? `(${c.code})` : ''}</option>)}
          </select>
          <span style={{ fontSize: 13, color: '#64748b' }}>{filteredSubjects.length} subjects</span>
        </div>
        <button onClick={() => { setShowAdd(true); setMsg(null) }} style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
          + Add Subject
        </button>
      </div>

      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 60px 80px 160px', gap: 10, padding: '12px 20px', background: '#f8fafc', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
          <span>Name</span><span>Course</span><span>Semester</span><span>Credits</span><span>Status</span><span>Actions</span>
        </div>
        {filteredSubjects.length === 0 ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8' }}>
            <div style={{ fontSize: 36, marginBottom: 10 }}>📖</div>
            <div style={{ fontWeight: 600 }}>No subjects found</div>
          </div>
        ) : filteredSubjects.map(s => (
          <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 60px 80px 160px', gap: 10, padding: '14px 20px', borderTop: '1px solid #f1f5f9', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{s.name}</div>
              {s.code && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>{s.code}</div>}
            </div>
            <div style={{ fontSize: 13, color: '#475569' }}>{s.courses?.code || s.courses?.name || '—'}</div>
            <div style={{ fontSize: 13, color: '#475569' }}>Sem {s.semesters?.semester_number || '—'}</div>
            <div style={{ fontSize: 13, color: '#475569', textAlign: 'center' }}>{s.credits || '—'}</div>
            <div>
              <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: s.is_active ? '#dcfce7' : '#fee2e2', color: s.is_active ? '#16a34a' : '#dc2626' }}>
                {s.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => openEdit(s)} style={{ padding: '5px 12px', background: '#ede9fe', color: '#7c3aed', fontWeight: 600, fontSize: 12, border: 'none', borderRadius: 7, cursor: 'pointer' }}>Edit</button>
              <button onClick={() => handleToggle(s)} disabled={loading} style={{ padding: '5px 12px', background: s.is_active ? '#fee2e2' : '#dcfce7', color: s.is_active ? '#dc2626' : '#16a34a', fontWeight: 600, fontSize: 12, border: 'none', borderRadius: 7, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.6 : 1 }}>
                {s.is_active ? 'Disable' : 'Enable'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
