export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { storageBackend } from '@/lib/utils'
import { formatDate } from '@/lib/datetime'

type Props = {
  scope: 'all' | 'mine'
  userId?: string
  status?: string
  q?: string
  type?: string
  course?: string
}

const STATUS_META: Record<string, { label: string; bg: string; fg: string }> = {
  pending:  { label: '⏳ Pending',  bg: '#fef9c3', fg: '#a16207' },
  approved: { label: '✅ Approved', bg: '#dcfce7', fg: '#15803d' },
  rejected: { label: '❌ Rejected', bg: '#fee2e2', fg: '#b91c1c' },
}

const BACKEND_META: Record<string, { label: string; bg: string; fg: string }> = {
  b2:       { label: '📦 B2',       bg: '#eff6ff', fg: '#1d4ed8' },
  r2:       { label: '🪣 R2',       bg: '#f5f3ff', fg: '#6d28d9' },
  drive:    { label: '☁️ Drive',    bg: '#ecfdf5', fg: '#047857' },
  supabase: { label: '🗄️ Supabase', bg: '#f1f5f9', fg: '#475569' },
}

export default async function ContentStatusReport({ scope, userId, status, q, type, course }: Props) {
  const service = createServiceClient()

  let resources: any[] = []
  let requests: any[] = []
  let openQueries = 0
  let subjects: any[] = []
  let semesters: any[] = []
  let courses: any[] = []
  let rtypes: any[] = []

  try {
    let query = service
      .from('resources')
      .select('id, title, status, is_published, created_at, file_url, storage_backend, file_size, uploaded_by, subject_id, course_id, resource_type_id, course:courses(name), semester:semesters(name,semester_number), subject:subjects(name), resource_types(name), profiles!resources_uploaded_by_fkey(full_name, email)')
      .order('created_at', { ascending: false }) as any

    if (scope === 'mine' && userId) query = query.eq('uploaded_by', userId)

    const { data } = await query
    resources = data || []
  } catch {}

  try {
    const { data } = await service
      .from('content_requests')
      .select('id, type, name, email, details, subject_name, resource_type, description, status, created_at')
      .in('status', ['new', 'pending', 'in_progress'])
      .order('created_at', { ascending: false }) as any
    requests = data || []
  } catch {}

  try {
    const { count } = await service.from('queries').select('*', { count: 'exact', head: true }).eq('status', 'pending') as any
    openQueries = count || 0
  } catch {}

  try {
    const [sub, sem, crs, rt] = await Promise.all([
      service.from('subjects').select('id,name,code,semester_id,is_active').eq('is_active', true).order('name') as any,
      service.from('semesters').select('id,name,semester_number,course_id') as any,
      service.from('courses').select('id,name,code').eq('is_active', true) as any,
      service.from('resource_types').select('id,name,slug,display_order').eq('is_active', true).order('display_order') as any,
    ])
    subjects = sub.data || []
    semesters = sem.data || []
    courses = crs.data || []
    rtypes = rt.data || []
  } catch {}

  // ---- counts ----
  const total    = resources.length
  const pending  = resources.filter(r => r.status === 'pending').length
  const approved = resources.filter(r => (r.status === 'approved' || r.status === 'published') && r.is_published !== false).length
  const rejected = resources.filter(r => r.status === 'rejected').length
  const live     = resources.filter(r => r.is_published).length

  // ---- breakdown by resource type ----
  const typeMap = new Map<string, { name: string; total: number; pending: number; approved: number; rejected: number }>()
  for (const r of resources) {
    const tname = (r.resource_types as any)?.name || 'Other'
    const t = typeMap.get(tname) || { name: tname, total: 0, pending: 0, approved: 0, rejected: 0 }
    t.total++
    if (r.status === 'pending') t.pending++
    else if (r.status === 'rejected') t.rejected++
    else t.approved++
    typeMap.set(tname, t)
  }
  const typeBreakdown = [...typeMap.values()].sort((a, b) => b.total - a.total)

  // ---- subject × type coverage matrix ----
  const semById = new Map(semesters.map((s: any) => [s.id, s]))
  const courseById = new Map(courses.map((c: any) => [c.id, c]))
  const rtNameById = new Map(rtypes.map((t: any) => [t.id, t.name]))
  const isLive = (r: any) => (r.status === 'approved' || r.status === 'published') && r.is_published !== false

  // cells[subjectId][typeName] = { live, pending }
  const cells = new Map<string, Map<string, { live: number; pending: number }>>()
  for (const r of resources) {
    const tname = rtNameById.get(r.resource_type_id) || (r.resource_types as any)?.name
    if (!r.subject_id || !tname) continue
    if (!cells.has(r.subject_id)) cells.set(r.subject_id, new Map())
    const m = cells.get(r.subject_id)!
    const c = m.get(tname) || { live: 0, pending: 0 }
    if (isLive(r)) c.live++
    else if (r.status === 'pending') c.pending++
    m.set(tname, c)
  }

  const subjectRows = subjects.map((s: any) => {
    const sem = semById.get(s.semester_id)
    const course = sem ? courseById.get(sem.course_id) : null
    const m = cells.get(s.id) || new Map<string, { live: number; pending: number }>()
    let liveTypes = 0, pendingTypes = 0, totalItems = 0
    const missing: string[] = []
    for (const t of rtypes) {
      const c = m.get(t.name) || { live: 0, pending: 0 }
      totalItems += c.live + c.pending
      if (c.live > 0) liveTypes++
      if (c.pending > 0 && c.live === 0) pendingTypes++
      if (c.live === 0) missing.push(t.name)
    }
    return { s, sem, course, m, liveTypes, pendingTypes, totalItems, missing }
  }).sort((a, b) => a.liveTypes - b.liveTypes || b.totalItems - a.totalItems || a.s.name.localeCompare(b.s.name))

  // ---- course-wise coverage summary ----
  const courseFilter = course || 'all'
  type CourseStat = { id: string; name: string; code?: string; subjects: number; withContent: number; liveTypes: number; slots: number; liveRes: number; pendingRes: number; totalRes: number; missing: number }
  const blankStat = (id: string, name: string, code?: string): CourseStat => ({ id, name, code, subjects: 0, withContent: 0, liveTypes: 0, slots: 0, liveRes: 0, pendingRes: 0, totalRes: 0, missing: 0 })
  const statMap = new Map<string, CourseStat>()
  for (const c of courses) statMap.set(c.id, blankStat(c.id, c.name, c.code))
  const ensureStat = (cid: string, fallback?: any) => {
    if (!statMap.has(cid)) {
      statMap.set(cid, blankStat(cid, fallback?.name || (cid ? 'Unknown course' : 'General / uncategorized'), fallback?.code))
    }
    return statMap.get(cid)!
  }
  for (const row of subjectRows) {
    const cid = row.sem?.course_id || ''
    const st = ensureStat(cid, row.course)
    st.subjects++
    st.slots += rtypes.length
    st.liveTypes += row.liveTypes
    st.missing += row.missing.length
    if (row.totalItems > 0) st.withContent++
  }
  for (const r of resources) {
    const st = ensureStat(r.course_id || '', (r.course as any))
    st.totalRes++
    if (isLive(r)) st.liveRes++
    else if (r.status === 'pending') st.pendingRes++
  }
  const UNASSIGNED = '__none'
  const courseRows = [...statMap.entries()]
    .filter(([cid, st]) => cid !== '' || st.subjects + st.totalRes > 0)
    .map(([cid, st]) => ({ key: cid === '' ? UNASSIGNED : cid, ...st }))
    .sort((a, b) => a.name.localeCompare(b.name))
  const activeCourse = courseRows.find(c => c.key === courseFilter)

  const rowsForCourse = (cid: string) =>
    cid === 'all' ? subjectRows : subjectRows.filter(r => (r.sem?.course_id || '') === (cid === UNASSIGNED ? '' : cid))
  const visibleSubjectRows = rowsForCourse(courseFilter)

  // ---- filters ----
  const statusFilter = status || 'all'
  const typeFilter = type || 'all'
  const search = (q || '').trim().toLowerCase()

  const filtered = resources.filter(r => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false
    if (typeFilter !== 'all' && ((r.resource_types as any)?.name || 'Other') !== typeFilter) return false
    if (courseFilter !== 'all' && (r.course_id || '') !== (courseFilter === UNASSIGNED ? '' : courseFilter)) return false
    if (search) {
      const hay = `${r.title} ${(r.subject as any)?.name || ''} ${(r.profiles as any)?.full_name || ''} ${(r.profiles as any)?.email || ''}`.toLowerCase()
      if (!hay.includes(search)) return false
    }
    return true
  })

  const basePath = scope === 'all' ? '/superadmin/content-status' : '/admin/content-status'
  const filterHref = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    const merged = { status: statusFilter === 'all' ? undefined : statusFilter, type: typeFilter === 'all' ? undefined : typeFilter, course: courseFilter === 'all' ? undefined : courseFilter, q: q || undefined, ...over }
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v)
    const s = p.toString()
    return s ? `${basePath}?${s}` : basePath
  }

  const card = (label: string, value: number, color: string, bg: string, emoji: string) => (
    <div key={label} style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', border: '1.5px solid #f1f5f9', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
      <div style={{ fontSize: 22, marginBottom: 8 }}>{emoji}</div>
      <div style={{ fontSize: 26, fontWeight: 900, color }}>{value}</div>
      <div style={{ fontSize: 12, color: '#64748b', marginTop: 4, fontWeight: 600 }}>{label}</div>
    </div>
  )

  const th: React.CSSProperties = { textAlign: 'left', padding: '10px 14px', fontSize: 11, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }
  const td: React.CSSProperties = { padding: '12px 14px', fontSize: 13, color: '#334155', borderBottom: '1px solid #f1f5f9', verticalAlign: 'top' }

  return (
    <div>
      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))', gap: 14, marginBottom: 28 }}>
        {card('Total Content', total, '#3b82f6', '#eff6ff', '📚')}
        {card('🟢 Live / Published', live, '#059669', '#ecfdf5', '🌐')}
        {card('⏳ Pending Review', pending, '#d97706', '#fffbeb', '⏳')}
        {card('❌ Rejected', rejected, '#dc2626', '#fef2f2', '❌')}
        {card('📨 Open Requests', requests.length, '#db2777', '#fdf2f8', '📨')}
        {card('💬 Open Queries', openQueries, '#ea580c', '#fff7ed', '💬')}
      </div>

      {/* Pending content requests — content students want but isn't uploaded */}
      {requests.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #fbcfe8', overflow: 'hidden', marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #fce7f3', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>📨 Pending Content Requests</h2>
              <p style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>Content students asked for that isn't uploaded yet</p>
            </div>
            {scope === 'all' && <Link href="/superadmin/content-requests" style={{ fontSize: 13, color: '#db2777', fontWeight: 700, textDecoration: 'none' }}>Manage →</Link>}
          </div>
          {requests.slice(0, 10).map((r, i) => (
            <div key={r.id} style={{ padding: '12px 20px', borderBottom: i < Math.min(requests.length, 10) - 1 ? '1px solid #fdf2f8' : 'none', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: r.type === 'report' ? '#fee2e2' : '#fef9c3', color: r.type === 'report' ? '#b91c1c' : '#a16207', whiteSpace: 'nowrap' as any, marginTop: 2 }}>
                {r.type === 'report' ? '🐛 Report' : '📥 Request'}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{r.name || r.subject_name || 'Content request'}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' as any }}>{r.details || r.description || ''}</div>
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', whiteSpace: 'nowrap' as any }}>{formatDate(r.created_at)}</div>
            </div>
          ))}
          {requests.length > 10 && <div style={{ padding: '10px 20px', fontSize: 12, color: '#db2777', fontWeight: 700 }}>+{requests.length - 10} more — view all in Requests</div>}
        </div>
      )}

      {/* Breakdown by content type */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>🗂️ Content by Type</h2>
          <p style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>Coverage gaps — types with many pending or zero approved</p>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={th}>Content Type</th>
                <th style={{ ...th, textAlign: 'right' }}>Total</th>
                <th style={{ ...th, textAlign: 'right' }}>✅ Live</th>
                <th style={{ ...th, textAlign: 'right' }}>⏳ Pending</th>
                <th style={{ ...th, textAlign: 'right' }}>❌ Rejected</th>
                <th style={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {typeBreakdown.map(t => {
                const liveCount = t.total - t.pending - t.rejected
                const health = t.total === 0 ? 'none' : liveCount === 0 ? 'empty' : t.pending > liveCount ? 'backlog' : 'ok'
                return (
                  <tr key={t.name}>
                    <td style={{ ...td, fontWeight: 700 }}>{t.name}</td>
                    <td style={{ ...td, textAlign: 'right' }}>{t.total}</td>
                    <td style={{ ...td, textAlign: 'right', color: '#059669', fontWeight: 700 }}>{liveCount}</td>
                    <td style={{ ...td, textAlign: 'right', color: t.pending > 0 ? '#d97706' : '#94a3b8', fontWeight: 700 }}>{t.pending}</td>
                    <td style={{ ...td, textAlign: 'right', color: t.rejected > 0 ? '#dc2626' : '#94a3b8' }}>{t.rejected}</td>
                    <td style={td}>
                      {health === 'empty' && <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: '#f1f5f9', color: '#64748b' }}>NO LIVE CONTENT</span>}
                      {health === 'backlog' && <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: '#fef9c3', color: '#a16207' }}>REVIEW BACKLOG</span>}
                      {health === 'ok' && <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: '#dcfce7', color: '#15803d' }}>OK</span>}
                    </td>
                  </tr>
                )
              })}
              {typeBreakdown.length === 0 && (
                <tr><td style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 32 }} colSpan={6}>No content yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Course-wise coverage — pick a course to drill into its matrix + content list */}
      {courseRows.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' as any, gap: 8 }}>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>🎓 Course-wise Coverage</h2>
              <p style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>Select a course to filter the coverage matrix and content list below</p>
            </div>
            {courseFilter !== 'all' && activeCourse && (
              <Link href={filterHref({ course: undefined })} style={{ fontSize: 12, fontWeight: 700, color: '#dc2626', textDecoration: 'none', background: '#fef2f2', padding: '6px 12px', borderRadius: 8 }}>
                ✕ Clear: {activeCourse.name}
              </Link>
            )}
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={th}>Course</th>
                  <th style={{ ...th, textAlign: 'right' }}>Subjects</th>
                  <th style={{ ...th, textAlign: 'right' }}>With Content</th>
                  <th style={{ ...th, textAlign: 'center' }}>Type Coverage</th>
                  <th style={{ ...th, textAlign: 'right' }}>✅ Live</th>
                  <th style={{ ...th, textAlign: 'right' }}>⏳ Pending</th>
                  <th style={{ ...th, textAlign: 'right' }}>📄 Resources</th>
                  <th style={th}></th>
                </tr>
              </thead>
              <tbody>
                {courseRows.map(c => {
                  const pct = c.slots ? Math.round((c.liveTypes / c.slots) * 100) : 0
                  const active = courseFilter === c.key
                  return (
                    <tr key={c.key} style={{ background: active ? '#eef2ff' : c.withContent === 0 && c.totalRes === 0 ? '#fef2f2' : 'transparent' }}>
                      <td style={{ ...td, fontWeight: 700 }}>
                        {c.name}
                        {c.code && <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600 }}> ({c.code})</span>}
                      </td>
                      <td style={{ ...td, textAlign: 'right' }}>{c.subjects || '—'}</td>
                      <td style={{ ...td, textAlign: 'right', color: c.withContent === 0 ? '#dc2626' : '#059669', fontWeight: 700 }}>{c.withContent || '—'}</td>
                      <td style={{ ...td, textAlign: 'center' }}>
                        <span style={{ fontSize: 12, fontWeight: 900, color: pct === 0 ? '#dc2626' : pct < 50 ? '#d97706' : '#059669' }}>{pct}%</span>
                      </td>
                      <td style={{ ...td, textAlign: 'right', color: '#059669', fontWeight: 700 }}>{c.liveRes || '—'}</td>
                      <td style={{ ...td, textAlign: 'right', color: c.pendingRes > 0 ? '#d97706' : '#94a3b8', fontWeight: 700 }}>{c.pendingRes || '—'}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{c.totalRes || '—'}</td>
                      <td style={td}>
                        <Link href={filterHref({ course: c.key })} style={{ fontSize: 12, color: active ? '#4f46e5' : '#64748b', fontWeight: 700, textDecoration: 'none', whiteSpace: 'nowrap' as any }}>
                          {active ? '● Active' : 'View →'}
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subject × Type coverage matrix */}
      {rtypes.length > 0 && subjects.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', marginBottom: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>
              🧩 Subject Coverage Matrix{activeCourse ? ` — ${activeCourse.name}` : ''}
            </h2>
            <p style={{ color: '#64748b', fontSize: 12, marginTop: 2 }}>
              ✅ = live content count · ⏳ = pending review · — = not uploaded. Sorted worst-first so gaps appear on top.
              {courseFilter !== 'all' && <> Showing only <strong>{activeCourse?.name || 'selected course'}</strong> subjects.</>}
            </p>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ ...th, position: 'sticky' as any, left: 0, background: '#fff', zIndex: 1 }}>Subject</th>
                  <th style={th}>Course / Sem</th>
                  {rtypes.map((t: any) => (
                    <th key={t.id} style={{ ...th, fontSize: 10, textAlign: 'center', minWidth: 74 }}>{t.name}</th>
                  ))}
                  <th style={{ ...th, textAlign: 'center' }}>Coverage</th>
                  <th style={{ ...th, minWidth: 200 }}>Missing / In Review</th>
                </tr>
              </thead>
              <tbody>
                {visibleSubjectRows.map(({ s, sem, course, m, liveTypes, pendingTypes, totalItems, missing }) => {
                  const covPct = rtypes.length ? Math.round((liveTypes / rtypes.length) * 100) : 0
                  const covColor = covPct === 0 ? '#dc2626' : covPct < 50 ? '#d97706' : '#059669'
                  return (
                    <tr key={s.id} style={{ background: totalItems === 0 ? '#fef2f2' : covPct < 50 ? '#fffbeb' : 'transparent' }}>
                      <td style={{ ...td, position: 'sticky' as any, left: 0, background: totalItems === 0 ? '#fef2f2' : covPct < 50 ? '#fffbeb' : '#fff', fontWeight: 700, whiteSpace: 'nowrap' as any }}>
                        {s.name}
                        {s.code && <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>{s.code}</div>}
                      </td>
                      <td style={{ ...td, whiteSpace: 'nowrap' as any, fontSize: 12 }}>
                        {course?.name || '—'}{sem ? ` · Sem ${sem.semester_number}` : ''}
                      </td>
                      {rtypes.map((t: any) => {
                        const c = m.get(t.name) || { live: 0, pending: 0 }
                        return (
                          <td key={t.id} style={{ ...td, textAlign: 'center', fontSize: 12, whiteSpace: 'nowrap' as any }}>
                            {c.live > 0 && <span style={{ color: '#059669', fontWeight: 800 }}>✅{c.live > 1 ? c.live : ''}</span>}
                            {c.live > 0 && c.pending > 0 && ' '}
                            {c.pending > 0 && <span style={{ color: '#d97706', fontWeight: 800 }}>⏳{c.pending > 1 ? c.pending : ''}</span>}
                            {c.live === 0 && c.pending === 0 && <span style={{ color: '#cbd5e1' }}>—</span>}
                          </td>
                        )
                      })}
                      <td style={{ ...td, textAlign: 'center' }}>
                        <span style={{ fontSize: 12, fontWeight: 900, color: covColor }}>{covPct}%</span>
                        <div style={{ fontSize: 10, color: '#94a3b8' }}>{liveTypes}/{rtypes.length} types</div>
                      </td>
                      <td style={{ ...td, fontSize: 11, color: '#64748b' }}>
                        {missing.length === 0
                          ? <span style={{ color: '#059669', fontWeight: 700 }}>Complete ✓</span>
                          : (
                            <span>
                              {missing.slice(0, 4).map(name => {
                                const c = m.get(name) || { live: 0, pending: 0 }
                                const short = name.replace(/s$/, '').replace('Previous Year Question', 'PYQ').replace('Reference Material', 'Ref')
                                return (
                                  <span key={name} style={{ display: 'inline-block', margin: '1px 3px 1px 0', padding: '1px 6px', borderRadius: 5,
                                    background: c.pending > 0 ? '#fef9c3' : '#fee2e2', color: c.pending > 0 ? '#a16207' : '#b91c1c', fontWeight: 700 }}>
                                    {short}{c.pending > 0 ? ' ⏳' : ''}
                                  </span>
                                )
                              })}
                              {missing.length > 4 && <span style={{ color: '#94a3b8' }}>+{missing.length - 4}</span>}
                            </span>
                          )}
                        {pendingTypes > 0 && liveTypes > 0 && <div style={{ marginTop: 3, color: '#d97706', fontWeight: 700 }}>⏳ {pendingTypes} type{pendingTypes > 1 ? 's' : ''} awaiting review</div>}
                      </td>
                    </tr>
                  )
                })}
                {visibleSubjectRows.length === 0 && (
                  <tr><td style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 32 }} colSpan={rtypes.length + 3}>No subjects found{courseFilter !== 'all' ? ' for this course' : ''}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full content list with filters */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9' }}>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: 0 }}>📄 All Content ({filtered.length})</h2>
        </div>

        {/* Filter bar */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', display: 'flex', gap: 10, flexWrap: 'wrap' as any, alignItems: 'center' }}>
          <form action={basePath} method="get" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' as any }}>
            <input type="text" name="q" defaultValue={q || ''} placeholder="Search title, subject, uploader…" style={{ padding: '8px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, minWidth: 220 }} />
            <select name="course" defaultValue={courseFilter} style={{ padding: '8px 10px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 13, fontWeight: 600, color: '#334155', background: '#fff', cursor: 'pointer' }}>
              <option value="all">All courses</option>
              {courseRows.map(c => (
                <option key={c.key} value={c.key}>{c.name}{c.code ? ` (${c.code})` : ''}</option>
              ))}
            </select>
            {statusFilter !== 'all' && <input type="hidden" name="status" value={statusFilter} />}
            {typeFilter !== 'all' && <input type="hidden" name="type" value={typeFilter} />}
            <button type="submit" style={{ padding: '8px 16px', background: '#0f172a', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>Search</button>
          </form>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as any }}>
            {['all', 'pending', 'approved', 'rejected'].map(s => (
              <Link key={s} href={filterHref({ status: s === 'all' ? undefined : s })}
                style={{ padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none',
                  background: statusFilter === s ? '#0f172a' : '#f1f5f9', color: statusFilter === s ? '#fff' : '#475569' }}>
                {s === 'all' ? 'All' : STATUS_META[s].label}
              </Link>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as any }}>
            <Link href={filterHref({ type: undefined })}
              style={{ padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none',
                background: typeFilter === 'all' ? '#7c3aed' : '#f5f3ff', color: typeFilter === 'all' ? '#fff' : '#7c3aed' }}>
              All types
            </Link>
            {typeBreakdown.map(t => (
              <Link key={t.name} href={filterHref({ type: t.name })}
                style={{ padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none',
                  background: typeFilter === t.name ? '#7c3aed' : '#f5f3ff', color: typeFilter === t.name ? '#fff' : '#7c3aed' }}>
                {t.name}
              </Link>
            ))}
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={th}>Content</th>
                <th style={th}>Type</th>
                <th style={th}>Subject / Semester</th>
                {scope === 'all' && <th style={th}>Uploaded By</th>}
                <th style={th}>Storage</th>
                <th style={th}>Uploaded</th>
                <th style={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 200).map(r => {
                const sm = STATUS_META[r.status] || { label: r.status, bg: '#f1f5f9', fg: '#64748b' }
                const bm = BACKEND_META[storageBackend(r.storage_backend, r.file_url)] || BACKEND_META.supabase
                const reviewHref = scope === 'all' ? `/superadmin/approvals/${r.id}` : `/admin/resources/${r.id}/edit`
                return (
                  <tr key={r.id}>
                    <td style={td}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{r.title}</div>
                      {r.file_url && !r.file_url.startsWith('pending-') && (
                        <a href={r.file_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: '#3b82f6', textDecoration: 'none' }}>Open file ↗</a>
                      )}
                    </td>
                    <td style={td}>{(r.resource_types as any)?.name || '—'}</td>
                    <td style={td}>
                      <div>{(r.subject as any)?.name || '—'}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        {(r.course as any)?.name}{(r.semester as any) ? ` · Sem ${(r.semester as any).semester_number}` : ''}
                      </div>
                    </td>
                    {scope === 'all' && (
                      <td style={td}>
                        <div>{(r.profiles as any)?.full_name || '—'}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{(r.profiles as any)?.email}</div>
                      </td>
                    )}
                    <td style={td}>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: bm.bg, color: bm.fg }}>{bm.label}</span>
                    </td>
                    <td style={{ ...td, whiteSpace: 'nowrap' as any }}>{formatDate(r.created_at)}</td>
                    <td style={td}>
                      <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: sm.bg, color: sm.fg, whiteSpace: 'nowrap' as any }}>{sm.label}</span>
                      <div style={{ marginTop: 4 }}>
                        <Link href={reviewHref} style={{ fontSize: 11, color: '#6366f1', fontWeight: 700, textDecoration: 'none' }}>
                          {r.status === 'pending' || r.status === 'rejected' ? 'Review →' : 'Edit →'}
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td style={{ ...td, textAlign: 'center', color: '#94a3b8', padding: 40 }} colSpan={scope === 'all' ? 7 : 6}>No content matches these filters</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 200 && (
          <div style={{ padding: '12px 20px', fontSize: 12, color: '#64748b', borderTop: '1px solid #f1f5f9' }}>
            Showing first 200 of {filtered.length} — use filters to narrow down.
          </div>
        )}
      </div>
    </div>
  )
}
