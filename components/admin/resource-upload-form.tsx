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
  const [files, setFiles]     = useState<File[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [uploadStage, setUploadStage]       = useState<UploadStage>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [currentFile, setCurrentFile]       = useState('')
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

  // Subjects are course-level: load every subject across the course's semesters
  useEffect(() => {
    if (!courseId) { setSubjects([]); setSubjectId(''); return }
    supabase.from('subjects')
      .select('id,name,code,semesters!inner(course_id,semester_number)')
      .eq('semesters.course_id', courseId)
      .eq('is_active', true)
      .order('name')
      .then(({ data }) => {
        const seen = new Set<string>()
        const list = (data || []).filter((s: any) => {
          if (seen.has(s.id)) return false
          seen.add(s.id)
          return true
        }).map((s: any) => ({ ...s, semester_number: s.semesters?.semester_number }))
        setSubjects(list)
      })
  }, [courseId])

  // "__syllabus__" is a pseudo-option meaning course-wide syllabus (no subject_id)
  const effectiveSubjectId = subjectId === '__syllabus__' ? '' : subjectId

  function addFiles(list: FileList | File[] | null) {
    if (!list) return
    const valid: File[] = []
    const skipped: string[] = []
    for (const f of Array.from(list)) {
      const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) { skipped.push(`${f.name} (not a PDF)`); continue }
      if (f.size > 50 * 1024 * 1024) { skipped.push(`${f.name} (>50MB)`); continue }
      valid.push(f)
    }
    setFiles(prev => {
      const keys = new Set(prev.map(p => `${p.name}:${p.size}`))
      return [...prev, ...valid.filter(v => !keys.has(`${v.name}:${v.size}`))]
    })
    if (skipped.length) setError(`Skipped: ${skipped.join(', ')}`)
    else setError('')
  }

  function removeFile(index: number) {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  function fileTitle(f: File, titlePrefix: string, isSingle: boolean): string {
    const base = f.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
    if (isSingle) return titlePrefix || base
    return titlePrefix ? `${titlePrefix} — ${base}` : base
  }

  // Uploads a single file through the chosen backend.
  // onProgress(stage, pct) reports 0-100 within this file.
  async function uploadOne(
    f: File, title: string, fd: FormData,
    onProgress: (stage: UploadStage, pct: number) => void,
  ): Promise<{ ok: boolean; error?: string; message?: string }> {
    const meta = {
      title,
      description: String(fd.get('description') || ''),
      resourceTypeId: String(fd.get('resourceTypeId') || ''),
      universityId: universityId || null,
      courseId: courseId || null,
      semesterId: semesterId || null,
      subjectId: effectiveSubjectId || null,
      year: String(fd.get('year') || '') || null,
      tags: String(fd.get('tags') || '').split(',').map(t => t.trim()).filter(Boolean),
      fileName: f.name,
      fileSize: f.size,
    }

    // B2: browser → Backblaze directly via presigned URL (any size).
    if (storage === 'b2') {
      const pRes = await fetch('/api/upload/presign', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(meta),
      })
      const pJson = await pRes.json().catch(() => ({}))
      if (!pRes.ok) return { ok: false, error: pJson.error || 'Could not start upload' }

      const putRes = await fetch(pJson.uploadUrl, { method: 'PUT', body: f, headers: { 'Content-Type': 'application/pdf' } })
      if (!putRes.ok) return { ok: false, error: 'Direct upload to storage failed — please retry' }

      onProgress('saving', 60)
      const cRes = await fetch('/api/upload/complete', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...meta, fileUrl: pJson.fileUrl, fileSize: f.size }),
      })
      const json = await cRes.json().catch(() => ({}))
      if (!cRes.ok) return { ok: false, error: json.error || 'Upload failed' }
      onProgress('approval', 90)
      return { ok: true, message: json.message }
    }

    // Non-B2 backends: >4MB files go up in ~3MB chunks, reassembled server-side.
    if (f.size > 4 * 1024 * 1024) {
      const uploadId = crypto.randomUUID()
      const CHUNK = 3 * 1024 * 1024
      const total = Math.ceil(f.size / CHUNK)

      for (let i = 0; i < total; i++) {
        const blob = f.slice(i * CHUNK, (i + 1) * CHUNK)
        const cRes = await fetch(`/api/upload/chunk?uploadId=${uploadId}&index=${i}&total=${total}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: blob,
        })
        if (!cRes.ok) {
          const j = await cRes.json().catch(() => ({}))
          return { ok: false, error: j.error || `Chunk ${i + 1}/${total} failed` }
        }
        onProgress('uploading', Math.round(((i + 1) / total) * 55))
      }

      onProgress('saving', 70)
      const cRes = await fetch('/api/upload/chunked', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...meta, storage, uploadId, totalChunks: total }),
      })
      const json = await cRes.json().catch(() => ({}))
      if (!cRes.ok) return { ok: false, error: json.error || 'Upload failed' }
      onProgress('approval', 92)
      return { ok: true, message: json.message }
    }

    // Small file: single multipart request.
    const up = new FormData()
    up.append('file', f)
    up.set('title', title)
    up.set('description', meta.description)
    up.set('resourceTypeId', meta.resourceTypeId)
    up.set('universityId', universityId || '')
    up.set('courseId', courseId || '')
    up.set('semesterId', semesterId || '')
    up.set('subjectId', effectiveSubjectId || '')
    up.set('storage', storage)
    up.set('year', meta.year || '')
    up.set('tags', meta.tags.join(','))

    onProgress('uploading', 40)
    const res = await fetch('/api/upload', { method: 'POST', body: up })
    onProgress('saving', 70)
    const json = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: json.error || 'Upload failed' }
    onProgress('approval', 90)
    return { ok: true, message: json.message }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (files.length === 0) { setError('Please add at least one PDF file'); return }
    setLoading(true); setError(''); setSuccess('')

    const fd = new FormData(e.currentTarget)
    const titlePrefix = String(fd.get('title') || '').trim()
    const isSingle = files.length === 1

    let succeeded = 0
    const failures: string[] = []

    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      const title = fileTitle(f, titlePrefix, isSingle)
      setCurrentFile(`${i + 1}/${files.length}: ${f.name}`)

      let result: { ok: boolean; error?: string; message?: string }
      try {
        result = await uploadOne(f, title, fd, (stage, pct) => {
          setUploadStage(stage)
          // Map per-file progress into overall batch progress
          setUploadProgress(Math.round(((i + pct / 100) / files.length) * 100))
        })
      } catch (err: any) {
        result = { ok: false, error: err?.message || 'Network error' }
      }

      if (result.ok) {
        succeeded++
      } else {
        failures.push(`${f.name}: ${result.error || 'failed'}`)
      }
    }

    setCurrentFile('')
    setUploadStage('done'); setUploadProgress(100)

    if (failures.length === 0) {
      setSuccess(`✅ ${succeeded} file${succeeded > 1 ? 's' : ''} submitted for approval!`)
      setFiles([])
      setTimeout(() => router.push('/admin'), 2500)
    } else {
      setError(`⚠️ ${succeeded} uploaded, ${failures.length} failed:\n${failures.slice(0, 5).join('\n')}${failures.length > 5 ? `\n…and ${failures.length - 5} more` : ''}`)
      // Keep successful files removed so a retry doesn't duplicate them
      setFiles(prev => prev.filter(f => failures.some(fail => fail.startsWith(f.name))))
    }
    setLoading(false)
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
            {currentFile && <span style={{ color: '#64748b', fontWeight: 500 }}> — {currentFile}</span>}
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
        <label style={lbl}>Title / Prefix {files.length <= 1 ? '*' : '(optional)'}</label>
        <input name="title" required={files.length <= 1} placeholder={files.length > 1 ? 'Optional prefix — each file keeps its own name' : 'e.g. Mathematics Unit 1 Notes'} style={inp} disabled={loading} />
        {files.length > 1 && <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Bulk mode: each resource is titled from its filename (prefix + filename if you enter one above)</div>}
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
        <label style={lbl}>PDF Files * (PDF only, max 50MB each — drag &amp; drop or click to browse)</label>
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
          style={{
            border: `2px dashed ${dragOver ? '#2563eb' : '#cbd5e1'}`,
            borderRadius: 12, padding: files.length ? '12px' : '28px 16px',
            background: dragOver ? '#eff6ff' : '#f8fafc',
            textAlign: 'center', transition: 'all .15s', cursor: 'pointer',
          }}
          onClick={() => document.getElementById('bulk-file-input')?.click()}
        >
          <input
            id="bulk-file-input"
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={e => { addFiles(e.target.files); e.target.value = '' }}
            disabled={loading}
            style={{ display: 'none' }}
          />
          {files.length === 0 ? (
            <div>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📄</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#475569' }}>Drop PDF files here, or click to browse</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>Select multiple files at once — each keeps its filename as the title</div>
            </div>
          ) : (
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#059669', marginBottom: 8 }}>
                ✅ {files.length} file{files.length > 1 ? 's' : ''} selected — drop more to add
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
                {files.map((f, i) => (
                  <div key={`${f.name}-${f.size}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 12px' }}>
                    <span style={{ fontSize: 16 }}>📕</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{(f.size / 1024 / 1024).toFixed(1)} MB</div>
                    </div>
                    <button type="button" onClick={ev => { ev.stopPropagation(); removeFile(i) }} disabled={loading}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 16, cursor: 'pointer', padding: '4px 8px' }}
                      aria-label={`Remove ${f.name}`}>
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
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
            <label style={optional}>Subject</label>
            <select value={subjectId} onChange={e => setSubjectId(e.target.value)} style={{ ...sel, fontSize: 16 }} disabled={loading || !courseId}>
              <option value="">Any subject</option>
              <option value="__syllabus__">📋 Syllabus — full course</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code}){s.semester_number ? ` — Sem ${s.semester_number}` : ''}</option>)}
            </select>
          </div>
          <div>
            <label style={optional}>Semester</label>
            <select value={semesterId} onChange={e => setSemesterId(e.target.value)} style={{ ...sel, fontSize: 16 }} disabled={loading}>
              <option value="">Any semester</option>
              {semesters.map(s => <option key={s.id} value={s.id}>Sem {s.semester_number} — {s.name}</option>)}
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
        <button type="submit" disabled={loading || files.length === 0} style={{
          flex: 1, padding: '13px 24px',
          background: (loading || files.length === 0) ? '#94a3b8' : 'linear-gradient(135deg,#2563eb,#4f46e5)',
          color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10,
          cursor: (loading || files.length === 0) ? 'not-allowed' : 'pointer',
          width: isMobile ? '100%' : undefined,
        }}>
          {loading ? `⏳ Uploading ${files.length > 1 ? `${currentFile || ''}` : ''}…` : files.length > 1 ? `⬆️ Submit ${files.length} Files for Approval` : '⬆️ Submit for Approval'}
        </button>
        <button type="button" onClick={() => router.back()} disabled={loading}
          style={{ padding: '13px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer', width: isMobile ? '100%' : undefined }}>
          Cancel
        </button>
      </div>

      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '12px 16px', fontSize: 13, color: '#1d4ed8' }}>
        ℹ️ Resource Type and at least one PDF are required — everything else is optional. In bulk mode each file is titled from its filename.
      </div>
    </form>
  )
}
