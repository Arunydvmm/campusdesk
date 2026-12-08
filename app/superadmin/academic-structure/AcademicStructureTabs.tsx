'use client'

import { useState, useRef, useEffect } from 'react'
import { formatDateTime } from '@/lib/datetime'

interface PreviewRow {
  rowNumber: number
  course_code: string
  course_name: string
  semester_number: number | string
  subject_code: string
  subject_name: string
  status: 'valid' | 'error'
}

interface ValidationError {
  row: number
  field: string
  message: string
}

interface ValidationResult {
  valid: boolean
  totalRows: number
  validRows: number
  errorRows: number
  errors: ValidationError[]
  preview: PreviewRow[]
}

interface ImportResult {
  success: boolean
  importId: string
  created: number
  updated: number
  skipped: number
  failed: number
  errors: { row: number; message: string }[]
}

interface CourseOption {
  id: string
  name: string
  code: string | null
  short_name?: string | null
  universities?: { name?: string } | null
}

interface HistoryItem {
  id: string
  filename: string
  mode: string
  status: string
  total_rows: number
  created_rows: number
  updated_rows: number
  skipped_rows: number
  failed_rows: number
  created_at: string
  reverted_at?: string | null
  profiles?: { full_name?: string; email?: string }
}

export default function AcademicStructureTabs() {
  const [activeTab, setActiveTab] = useState<'import' | 'history' | 'courses' | 'subjects'>('import')
  const [dragging, setDragging] = useState(false)
  const [fileName, setFileName] = useState('')
  const [validating, setValidating] = useState(false)
  const [validation, setValidation] = useState<ValidationResult | null>(null)
  const [mode, setMode] = useState<'create_only' | 'update_existing'>('create_only')
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [importError, setImportError] = useState('')
  const [parsedRows, setParsedRows] = useState<PreviewRow[]>([])
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [revertingId, setRevertingId] = useState<string | null>(null)
  const [revertMsg, setRevertMsg] = useState('')
  const [courses, setCourses] = useState<CourseOption[]>([])
  const [targetCourseId, setTargetCourseId] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const tabStyle = (tab: string) => ({
    padding: '10px 20px',
    border: 'none',
    borderBottom: activeTab === tab ? '3px solid #7c3aed' : '3px solid transparent',
    background: 'none',
    cursor: 'pointer',
    fontWeight: activeTab === tab ? 700 : 500,
    color: activeTab === tab ? '#7c3aed' : '#64748b',
    fontSize: 14,
    transition: 'all 0.15s',
  } as React.CSSProperties)

  async function loadCourses() {
    try {
      const res = await fetch('/api/superadmin/courses')
      const data = await res.json()
      setCourses(Array.isArray(data) ? data : [])
    } catch {}
  }

  async function handleFile(file: File) {
    setFileName(file.name)
    setValidation(null)
    setImportResult(null)
    setImportError('')
    setParsedRows([])
    setValidating(true)

    const fd = new FormData()
    fd.append('file', file)
    if (targetCourseId) fd.append('course_id', targetCourseId)

    try {
      const res = await fetch('/api/superadmin/academic-structure/validate', { method: 'POST', body: fd })
      const result: ValidationResult = await res.json()
      setValidation(result)
      setParsedRows(result.preview || [])
    } catch (e: any) {
      setImportError(e.message || 'Validation failed')
    } finally {
      setValidating(false)
    }
  }

  async function handleImport() {
    if (!parsedRows.length) return
    setImporting(true)
    setImportResult(null)
    setImportError('')

    const validRows = parsedRows
      .filter(r => r.status === 'valid')
      .map(r => ({
        course_code: r.course_code,
        course_name: r.course_name,
        semester_number: Number(r.semester_number),
        subject_code: r.subject_code,
        subject_name: r.subject_name,
      }))

    try {
      const res = await fetch('/api/superadmin/academic-structure/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: validRows, mode, filename: fileName, targetCourseId: targetCourseId || undefined }),
      })
      const result: ImportResult = await res.json()
      if (!res.ok) {
        setImportError((result as any).error || 'Import failed')
      } else {
        setImportResult(result)
      }
    } catch (e: any) {
      setImportError(e.message || 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  async function loadHistory() {
    setHistoryLoading(true)
    try {
      const res = await fetch('/api/superadmin/academic-structure/history')
      const data = await res.json()
      setHistory(Array.isArray(data) ? data : [])
    } catch {}
    setHistoryLoading(false)
  }

  async function handleRevert(item: HistoryItem) {
    if (!confirm(`Revert import "${item.filename}"?\n\nThis will delete subjects/courses/semesters created by this import and restore any updated subjects to their previous values.`)) return
    setRevertingId(item.id)
    setRevertMsg('')
    try {
      const res = await fetch('/api/superadmin/academic-structure/revert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importId: item.id }),
      })
      const result = await res.json()
      if (!res.ok) {
        setRevertMsg(result.error || 'Revert failed')
      } else {
        setRevertMsg(`↩ Reverted: ${result.deleted} deleted, ${result.restored} restored, ${result.skipped} kept`)
        loadHistory()
      }
    } catch (e: any) {
      setRevertMsg(e.message || 'Revert failed')
    } finally {
      setRevertingId(null)
    }
  }

  useEffect(() => { loadCourses() }, [])

  function handleTabChange(tab: 'import' | 'history' | 'courses' | 'subjects') {
    setActiveTab(tab)
    if (tab === 'history') loadHistory()
    if (tab === 'import') loadCourses()
  }

  const statusColor = (status: string) => {
    if (status === 'completed') return '#16a34a'
    if (status === 'failed') return '#dc2626'
    if (status === 'processing') return '#d97706'
    return '#64748b'
  }

  return (
    <div style={{ fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Tab Bar */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', marginBottom: 24 }}>
        <button style={tabStyle('import')} onClick={() => handleTabChange('import')}>📥 Import</button>
        <button style={tabStyle('history')} onClick={() => handleTabChange('history')}>📋 History</button>
        <button style={tabStyle('courses')} onClick={() => handleTabChange('courses')}>📚 Courses</button>
        <button style={tabStyle('subjects')} onClick={() => handleTabChange('subjects')}>📖 Subjects</button>
      </div>

      {/* Import Tab */}
      {activeTab === 'import' && (
        <div>
          {/* Download Template */}
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>Step 1: Download Template</h2>
            <a
              href="/api/superadmin/academic-structure/template"
              download
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#7c3aed', color: '#fff', padding: '10px 20px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}
            >
              ⬇ Download Excel Template
            </a>
          </div>

          {/* Upload Area */}
          <div style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 8px' }}>Step 2: Upload File</h2>
            <div style={{ marginBottom: 16, maxWidth: 420 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>
                Target Course <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span>
              </label>
              <select
                value={targetCourseId}
                onChange={e => {
                  setTargetCourseId(e.target.value)
                  // Course choice affects validation — force re-upload
                  setValidation(null)
                  setParsedRows([])
                  setImportResult(null)
                }}
                style={{ width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, color: '#0f172a', background: '#fff' }}
              >
                <option value="">Auto — use course columns from file</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name}{c.code ? ` (${c.code})` : ''}{c.universities?.name ? ` — ${c.universities.name}` : ''}
                  </option>
                ))}
              </select>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                {targetCourseId
                  ? 'All rows will be imported under the selected course — course_code/course_name columns are ignored. Re-upload the file after changing this.'
                  : 'Leave on Auto to read the course from each row of the file.'}
              </div>
            </div>
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => {
                e.preventDefault()
                setDragging(false)
                const f = e.dataTransfer.files[0]
                if (f) handleFile(f)
              }}
              onClick={() => fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${dragging ? '#7c3aed' : '#cbd5e1'}`,
                borderRadius: 12,
                padding: '40px 24px',
                textAlign: 'center',
                cursor: 'pointer',
                background: dragging ? '#f5f3ff' : '#f8fafc',
                transition: 'all 0.15s',
              }}
            >
              <div style={{ fontSize: 32, marginBottom: 8 }}>📁</div>
              <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>
                {fileName || 'Drag & drop your .xlsx or .csv file here'}
              </div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>or click to browse</div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv,.xls"
                style={{ display: 'none' }}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
              />
            </div>
          </div>

          {validating && (
            <div style={{ padding: '16px', background: '#f1f5f9', borderRadius: 8, marginBottom: 16, color: '#475569', fontWeight: 600 }}>
              ⏳ Validating file...
            </div>
          )}

          {/* Validation Results */}
          {validation && (
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 12px' }}>Step 3: Preview & Validate</h2>

              {/* Summary Cards */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                {[
                  { label: 'Total Rows', value: validation.totalRows, color: '#3b82f6' },
                  { label: 'Valid', value: validation.validRows, color: '#16a34a' },
                  { label: 'Errors', value: validation.errorRows, color: '#dc2626' },
                ].map(card => (
                  <div key={card.label} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, padding: '14px 20px', minWidth: 110 }}>
                    <div style={{ fontSize: 24, fontWeight: 800, color: card.color }}>{card.value}</div>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600, marginTop: 2 }}>{card.label}</div>
                  </div>
                ))}
              </div>

              {/* Error list */}
              {validation.errors.length > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 16, marginBottom: 16, maxHeight: 180, overflowY: 'auto' }}>
                  <div style={{ fontWeight: 700, color: '#dc2626', marginBottom: 8, fontSize: 13 }}>Validation Errors</div>
                  {validation.errors.map((e, i) => (
                    <div key={i} style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 4 }}>
                      Row {e.row} · <strong>{e.field}</strong>: {e.message}
                    </div>
                  ))}
                </div>
              )}

              {/* Preview Table */}
              <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      {['Row #', 'Course Code', 'Course Name', 'Sem #', 'Subject Code', 'Subject Name', 'Status'].map(h => (
                        <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, color: '#475569', borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRows.map((row, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f5f9', background: row.status === 'error' ? '#fef9f9' : 'transparent' }}>
                        <td style={{ padding: '8px 12px', color: '#94a3b8' }}>{row.rowNumber}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 600, color: '#334155' }}>{row.course_code}</td>
                        <td style={{ padding: '8px 12px', color: '#475569' }}>{row.course_name}</td>
                        <td style={{ padding: '8px 12px', color: '#475569' }}>{String(row.semester_number)}</td>
                        <td style={{ padding: '8px 12px', fontWeight: 600, color: '#334155' }}>{row.subject_code}</td>
                        <td style={{ padding: '8px 12px', color: '#475569' }}>{row.subject_name}</td>
                        <td style={{ padding: '8px 12px' }}>
                          <span style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 9999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: row.status === 'valid' ? '#dcfce7' : '#fee2e2',
                            color: row.status === 'valid' ? '#16a34a' : '#dc2626',
                          }}>
                            {row.status === 'valid' ? '✓ Valid' : '✗ Error'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Import Mode + Confirm */}
          {validation && validation.validRows > 0 && !importResult && (
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 24, marginBottom: 24 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 16px' }}>Step 4: Choose Import Mode</h2>
              <div style={{ display: 'flex', gap: 24, marginBottom: 20 }}>
                {([
                  { value: 'create_only', label: 'Create Only', desc: 'Skip rows where subject already exists' },
                  { value: 'update_existing', label: 'Update Existing', desc: 'Update subjects that already exist' },
                ] as const).map(opt => (
                  <label key={opt.value} style={{ display: 'flex', gap: 10, cursor: 'pointer', alignItems: 'flex-start' }}>
                    <input
                      type="radio"
                      name="mode"
                      value={opt.value}
                      checked={mode === opt.value}
                      onChange={() => setMode(opt.value)}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14 }}>{opt.label}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
              <button
                onClick={handleImport}
                disabled={importing}
                style={{
                  background: importing ? '#a78bfa' : '#7c3aed',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '12px 28px',
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: importing ? 'not-allowed' : 'pointer',
                }}
              >
                {importing ? '⏳ Importing...' : `✅ Confirm Import (${validation.validRows} rows)`}
              </button>
            </div>
          )}

          {/* Import Result */}
          {importResult && (
            <div style={{ background: importResult.failed > 0 ? '#fffbeb' : '#f0fdf4', border: `1px solid ${importResult.failed > 0 ? '#fde68a' : '#bbf7d0'}`, borderRadius: 12, padding: 24, marginBottom: 24 }}>
              <div style={{ fontWeight: 800, fontSize: 18, color: importResult.failed > 0 ? '#92400e' : '#14532d', marginBottom: 12 }}>
                {importResult.failed > 0 ? '⚠️ Import Completed with Errors' : '✅ Import Successful!'}
              </div>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {[
                  { label: 'Created', value: importResult.created, color: '#16a34a' },
                  { label: 'Updated', value: importResult.updated, color: '#2563eb' },
                  { label: 'Skipped', value: importResult.skipped, color: '#d97706' },
                  { label: 'Failed', value: importResult.failed, color: '#dc2626' },
                ].map(stat => (
                  <div key={stat.label} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 22, fontWeight: 800, color: stat.color }}>{stat.value}</div>
                    <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>{stat.label}</div>
                  </div>
                ))}
              </div>
              {importResult.errors.length > 0 && (
                <div style={{ marginTop: 16, maxHeight: 160, overflowY: 'auto' }}>
                  {importResult.errors.map((e, i) => (
                    <div key={i} style={{ fontSize: 13, color: '#7f1d1d', marginBottom: 4 }}>Row {e.row}: {e.message}</div>
                  ))}
                </div>
              )}
            </div>
          )}

          {importError && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: 16, color: '#dc2626', fontWeight: 600 }}>
              ❌ {importError}
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: 0 }}>Import History</h2>
            <button
              onClick={loadHistory}
              style={{ background: '#f1f5f9', border: 'none', borderRadius: 8, padding: '8px 16px', cursor: 'pointer', fontWeight: 600, color: '#475569', fontSize: 13 }}
            >
              🔄 Refresh
            </button>
          </div>
          {revertMsg && (
            <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 8, background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#14532d', fontSize: 13, fontWeight: 600 }}>
              {revertMsg}
            </div>
          )}
          {historyLoading ? (
            <div style={{ padding: 24, color: '#94a3b8', textAlign: 'center' }}>Loading...</div>
          ) : history.length === 0 ? (
            <div style={{ padding: 40, color: '#94a3b8', textAlign: 'center', border: '1px solid #e2e8f0', borderRadius: 8 }}>No imports yet.</div>
          ) : (
            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 8 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ background: '#f1f5f9' }}>
                    {['Filename', 'Date', 'Mode', 'Status', 'Created', 'Updated', 'Skipped', 'Failed', ''].map(h => (
                      <th key={h} style={{ padding: '10px 12px', textAlign: 'left', fontWeight: 700, color: '#475569', borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '10px 12px', color: '#334155', fontWeight: 600, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.filename}</td>
                      <td style={{ padding: '10px 12px', color: '#475569', whiteSpace: 'nowrap' }}>{formatDateTime(item.created_at)}</td>
                      <td style={{ padding: '10px 12px', color: '#475569' }}>{item.mode === 'create_only' ? 'Create Only' : 'Update Existing'}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span style={{ padding: '2px 10px', borderRadius: 9999, fontSize: 11, fontWeight: 700, background: item.status === 'completed' ? '#dcfce7' : item.status === 'failed' ? '#fee2e2' : '#fef3c7', color: statusColor(item.status) }}>
                          {item.status}
                        </span>
                        {item.reverted_at && (
                          <span style={{ marginLeft: 6, padding: '2px 10px', borderRadius: 9999, fontSize: 11, fontWeight: 700, background: '#f1f5f9', color: '#475569' }}>
                            ↩ reverted
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#16a34a', fontWeight: 700 }}>{item.created_rows}</td>
                      <td style={{ padding: '10px 12px', color: '#2563eb', fontWeight: 700 }}>{item.updated_rows}</td>
                      <td style={{ padding: '10px 12px', color: '#d97706', fontWeight: 700 }}>{item.skipped_rows}</td>
                      <td style={{ padding: '10px 12px', color: '#dc2626', fontWeight: 700 }}>{item.failed_rows}</td>
                      <td style={{ padding: '10px 12px', whiteSpace: 'nowrap' }}>
                        {!item.reverted_at && item.status === 'completed' && (item.created_rows > 0 || item.updated_rows > 0) && (
                          <button
                            onClick={() => handleRevert(item)}
                            disabled={revertingId === item.id}
                            style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '5px 12px', cursor: revertingId === item.id ? 'wait' : 'pointer', fontWeight: 700, color: '#dc2626', fontSize: 12 }}
                          >
                            {revertingId === item.id ? 'Reverting…' : '↩ Revert'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Courses Tab */}
      {activeTab === 'courses' && (
        <div style={{ textAlign: 'center', paddingTop: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📚</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Manage Courses</div>
          <div style={{ color: '#64748b', marginBottom: 24 }}>Create and manage courses for all universities</div>
          <a
            href="/superadmin/courses"
            style={{ display: 'inline-block', background: '#7c3aed', color: '#fff', padding: '12px 28px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 15 }}
          >
            Go to Courses →
          </a>
        </div>
      )}

      {/* Subjects Tab */}
      {activeTab === 'subjects' && (
        <div style={{ textAlign: 'center', paddingTop: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📖</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 8 }}>Manage Subjects</div>
          <div style={{ color: '#64748b', marginBottom: 24 }}>Create and manage subjects for all courses and semesters</div>
          <a
            href="/superadmin/subjects"
            style={{ display: 'inline-block', background: '#7c3aed', color: '#fff', padding: '12px 28px', borderRadius: 8, textDecoration: 'none', fontWeight: 700, fontSize: 15 }}
          >
            Go to Subjects →
          </a>
        </div>
      )}
    </div>
  )
}
