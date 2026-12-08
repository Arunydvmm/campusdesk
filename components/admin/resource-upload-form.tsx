'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Props { universities: any[]; resourceTypes: any[]; academicYears?: any[]; driveEnabled?: boolean; r2Enabled?: boolean; b2Enabled?: boolean }

type UploadStage = null | 'uploading' | 'saving' | 'approval' | 'done'

const stageLabels: Record<Exclude<UploadStage, null>, string> = {
  uploading: 'Uploading file...',
  saving:    'Saving to database...',
  approval:  'Creating approval request...',
  done:      'Done!',
}

export function ResourceUploadForm({ universities, resourceTypes, driveEnabled = false, r2Enabled = false, b2Enabled = false }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [file, setFile]       = useState<File | null>(null)
  const [uploadStage, setUploadStage]       = useState<UploadStage>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isMobile, setIsMobile] = useState(false)
  const [storage, setStorage] = useState<'drive' | 'supabase' | 'r2' | 'b2'>(b2Enabled ? 'b2' : r2Enabled ? 'r2' : driveEnabled ? 'drive' : 'supabase')

  useEffect(() => {
    function handleResize() { setIsMobile(window.innerWidth < 768) }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const [universityId, setUniversityId] = useState('')
  const [courseId, setCourseId]         = useState('')
  const [semesterId, setSemesterId]     = useState('')
  const [subjectId, setSubjectId]       = useState('')
  const [courses, setCourses]           = useState<any[]>([])
  const [semesters, setSemesters]       = useState<any[]>([])
  const [subjects, setSubjects]         = useState<any[]>([])

  useEffect(() => {
    if (!universityId) { setCourses([]); setCourseId(''); return }
    supabase.from('courses').select('id,name,code').eq('university_id', universityId).eq('is_active', true).order('name')
      .then(({ data }) => setCourses(data || []))
  }, [universityId])

  useEffect(() => {
    if (!courseId) { setSemesters([]); setSemesterId(''); return }
    supabase.from('semesters').select('id,name,semester_number').eq('course_id', courseId).eq('is_active', true).order('semester_number')
      .then(({ data }) => setSemesters(data || []))
  }, [courseId])

  useEffect(() => {
    if (!semesterId) { setSubjects([]); setSubjectId(''); return }
    supabase.from('subjects').select('id,name,code').eq('semester_id', semesterId).eq('is_active', true).order('name')
      .then(({ data }) => setSubjects(data || []))
  }, [semesterId])

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    if (f.type !== 'application/pdf') { setError('Only PDF files are allowed'); return }
    if (f.size > 50 * 1024 * 1024) { setError('File must be under 50MB'); return }
    setFile(f); setError('')
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!file) { setError('Please select a PDF file'); return }
    setLoading(true); setError(''); setSuccess('')

    setUploadStage('uploading'); setUploadProgress(25)

    try {
      const fd = new FormData(e.currentTarget)
      fd.append('file', file)
      fd.set('universityId', universityId || '')
      fd.set('courseId', courseId || '')
      fd.set('semesterId', semesterId || '')
      fd.set('subjectId', subjectId || '')
      fd.set('storage', storage)

      const meta = {
        title: String(fd.get('title') || ''),
        description: String(fd.get('description') || ''),
        resourceTypeId: String(fd.get('resourceTypeId') || ''),
        universityId: universityId || null,
        courseId: courseId || null,
        semesterId: semesterId || null,
        subjectId: subjectId || null,
        year: String(fd.get('year') || '') || null,
        tags: String(fd.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean),
        fileName: file.name,
        fileSize: file.size,
      }

      // B2 uploads go browser → Backblaze directly via presigned URL,
      // bypassing Vercel's ~4.5MB request body limit.
      if (storage === 'b2') {
        const pRes = await fetch('/api/upload/presign', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(meta),
        })
        const pJson = await pRes.json().catch(() => ({}))
        if (!pRes.ok) { setError(pJson.error || 'Could not start upload'); setUploadStage(null); return }

        const putRes = await fetch(pJson.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': 'application/pdf' } })
        if (!putRes.ok) { setError('Direct upload to storage failed — please retry'); setUploadStage(null); return }

        setUploadStage('saving'); setUploadProgress(60)

        const cRes = await fetch('/api/upload/complete', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...meta, fileUrl: pJson.fileUrl, fileSize: file.size }),
        })
        const json = await cRes.json().catch(() => ({}))
        if (!cRes.ok) { setError(json.error || 'Upload failed'); setUploadStage(null); return }

        setUploadStage('approval'); setUploadProgress(85)
        setSuccess(json.message || '✅ Submitted for approval!')
        setUploadStage('done'); setUploadProgress(100)
        setTimeout(() => router.push('/admin'), 2500)
        return
      }

      // Non-B2 backends can't receive >4MB in one request (Vercel limit),
      // so upload the file in ~3MB chunks and reassemble server-side.
      if (file.size > 4 * 1024 * 1024) {
        const uploadId = crypto.randomUUID()
        const CHUNK = 3 * 1024 * 1024
        const total = Math.ceil(file.size / CHUNK)

        for (let i = 0; i < total; i++) {
          const blob = file.slice(i * CHUNK, (i + 1) * CHUNK)
          const cRes = await fetch(`/api/upload/chunk?uploadId=${uploadId}&index=${i}&total=${total}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/octet-stream' },
            body: blob,
          })
          if (!cRes.ok) {
            const j = await cRes.json().catch(() => ({}))
            setError(j.error || `Chunk ${i + 1}/${total} failed — please retry`)
            setUploadStage(null)
            return
          }
          setUploadProgress(Math.round(((i + 1) / total) * 55))
        }

        setUploadStage('saving'); setUploadProgress(70)

        const cRes = await fetch('/api/upload/chunked', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...meta, storage, uploadId, totalChunks: total }),
        })
        const json = await cRes.json().catch(() => ({}))
        if (!cRes.ok) { setError(json.error || 'Upload failed'); setUploadStage(null); return }

        setUploadStage('approval'); setUploadProgress(90)
        setSuccess(json.message || '✅ Submitted for approval!')
        setUploadStage('done'); setUploadProgress(100)
        setTimeout(() => router.push('/admin'), 2500)
        return
      }

      const res = await fetch('/api/upload', { method: 'POST', body: fd })

      setUploadStage('saving'); setUploadProgress(60)

      const json = await res.json().catch(() => ({}))
      if (!res.ok) { setError(json.error || 'Upload failed'); setUploadStage(null); return }

      setUploadStage('approval'); setUploadProgress(85)

      setSuccess(json.message || '✅ Submitted for approval!')
      setUploadStage('done'); setUploadProgress(100)

      setTimeout(() => router.push('/admin'), 2500)
    } catch (err: any) {
      setError(err.message || 'Upload failed')
      setUploadStage(null)
    } finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const sel: any = { ...inp, cursor: 'pointer' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }
  const optional: any = { ...lbl, fontWeight: 500, color: '#64748b' }

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>

      {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
      {success && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', color: '#16a34a', fontSize: 14 }}>{success}</div>}

      {uploadStage !== null && (
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
            {uploadStage === 'uploading' && storage === 'drive' ? 'Uploading to Google Drive...' : uploadStage === 'uploading' && storage === 'r2' ? 'Uploading to Cloudflare R2...' : uploadStage === 'uploading' && storage === 'b2' ? 'Uploading to Backblaze B2...' : stageLabels[uploadStage]}
          </div>
          <div style={{ width: '100%', background: '#f1f5f9', borderRadius: 8, overflow: 'hidden', height: 8 }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, #2563eb, #7c3aed)',
                borderRadius: 8,
                width: `${uploadProgress}%`,
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>
      )}

      <div>
        <label style={lbl}>Title *</label>
        <input name="title" required placeholder="e.g. Mathematics Unit 1 Notes" style={inp} disabled={loading} />
      </div>

      <div>
        <label style={lbl}>Resource Type *</label>
        <select name="resourceTypeId" required style={sel} disabled={loading}>
          <option value="">Select type…</option>
          {resourceTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>

      <div>
        <label style={lbl}>Storage Location</label>
        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr 1fr', gap: 12 }}>
          {b2Enabled && (
            <button type="button" onClick={() => setStorage('b2')} disabled={loading}
              style={{ padding: '14px 16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left', border: storage === 'b2' ? '2px solid #2563eb' : '1.5px solid #e2e8f0', background: storage === 'b2' ? '#eff6ff' : '#fff' }}>
              <div style={{ fontSize: 22, marginBottom: 4 }}>📦</div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Backblaze B2</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Recommended — 10GB free, no card needed</div>
            </button>
          )}
          {r2Enabled && (
            <button type="button" onClick={() => setStorage('r2')} disabled={loading}
              style={{ padding: '14px 16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left', border: storage === 'r2' ? '2px solid #2563eb' : '1.5px solid #e2e8f0', background: storage === 'r2' ? '#eff6ff' : '#fff' }}>
              <div style={{ fontSize: 22, marginBottom: 4 }}>🪣</div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Cloudflare R2</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Recommended — 10GB free, never expires</div>
            </button>
          )}
          {driveEnabled && (
            <button type="button" onClick={() => setStorage('drive')} disabled={loading}
              style={{ padding: '14px 16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left', border: storage === 'drive' ? '2px solid #2563eb' : '1.5px solid #e2e8f0', background: storage === 'drive' ? '#eff6ff' : '#fff' }}>
              <div style={{ fontSize: 22, marginBottom: 4 }}>☁️</div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Google Drive</div>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Recommended — keeps Supabase storage free</div>
            </button>
          )}
          <button type="button" onClick={() => setStorage('supabase')} disabled={loading}
            style={{ padding: '14px 16px', borderRadius: 12, cursor: 'pointer', textAlign: 'left', border: storage === 'supabase' ? '2px solid #2563eb' : '1.5px solid #e2e8f0', background: storage === 'supabase' ? '#eff6ff' : '#fff' }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>🗄️</div>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>Supabase Storage</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Stores file in Supabase bucket</div>
          </button>
        </div>
        {b2Enabled && (
          <div style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>
            ℹ️ B2 uploads go directly from your browser (fastest, any size). Files over ~4MB on other backends upload in automatic chunks.
          </div>
        )}
      </div>

      <div>
        <label style={lbl}>PDF File * (max 50MB)</label>
        <input type="file" accept=".pdf,application/pdf" onChange={handleFile} required disabled={loading}
          style={{ ...inp, padding: '8px', cursor: 'pointer' }} />
        {file && <div style={{ marginTop: 6, fontSize: 13, color: '#16a34a', fontWeight: 600 }}>✅ {file.name} ({(file.size / 1024 / 1024).toFixed(1)} MB)</div>}
      </div>

      <div style={{ background: '#f8fafc', borderRadius: 12, padding: 20, border: '1px solid #e2e8f0' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#475569', marginBottom: 16 }}>Optional Details</div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 14 }}>
          <div>
            <label style={optional}>University</label>
            <select value={universityId} onChange={e => { setUniversityId(e.target.value); setCourseId(''); setSemesterId(''); setSubjectId('') }} style={{ ...sel, fontSize: 16 }} disabled={loading}>
              <option value="">Any university</option>
              {universities.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label style={optional}>Course</label>
            <select value={courseId} onChange={e => { setCourseId(e.target.value); setSemesterId(''); setSubjectId('') }} style={{ ...sel, fontSize: 16 }} disabled={loading}>
              <option value="">Any course</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
          </div>
          <div>
            <label style={optional}>Semester</label>
            <select value={semesterId} onChange={e => { setSemesterId(e.target.value); setSubjectId('') }} style={{ ...sel, fontSize: 16 }} disabled={loading}>
              <option value="">Any semester</option>
              {semesters.map(s => <option key={s.id} value={s.id}>Sem {s.semester_number} — {s.name}</option>)}
            </select>
          </div>
          <div>
            <label style={optional}>Subject</label>
            <select value={subjectId} onChange={e => setSubjectId(e.target.value)} style={{ ...sel, fontSize: 16 }} disabled={loading}>
              <option value="">Any subject</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 14, marginTop: 14 }}>
          <div>
            <label style={optional}>Year</label>
            <input name="year" placeholder="e.g. 2024" style={{ ...inp, fontSize: 16 }} disabled={loading} />
          </div>
          <div>
            <label style={optional}>Tags (comma-separated)</label>
            <input name="tags" placeholder="exam, unit1, important" style={{ ...inp, fontSize: 16 }} disabled={loading} />
          </div>
        </div>
      </div>

      <div>
        <label style={optional}>Description</label>
        <textarea name="description" rows={3} placeholder="Brief description..." style={{ ...inp, resize: 'vertical' as any, fontSize: 16 }} disabled={loading} />
      </div>

      <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 12 }}>
        <button type="submit" disabled={loading || !file} style={{
          flex: 1, padding: '13px 24px',
          background: (loading || !file) ? '#94a3b8' : 'linear-gradient(135deg,#2563eb,#4f46e5)',
          color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10,
          cursor: (loading || !file) ? 'not-allowed' : 'pointer',
          width: isMobile ? '100%' : undefined,
        }}>
          {loading ? '⏳ Uploading…' : '⬆️ Submit for Approval'}
        </button>
        <button type="button" onClick={() => router.back()} disabled={loading}
          style={{ padding: '13px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer', width: isMobile ? '100%' : undefined }}>
          Cancel
        </button>
      </div>

      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#1d4ed8' }}>
        ℹ️ Only Title, Resource Type and PDF are required. All other fields are optional.
      </div>
    </form>
  )
}
