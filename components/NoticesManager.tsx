'use client'

import { useState, useEffect, useRef } from 'react'

const CATS: Record<string, { label: string; icon: string; color: string; bg: string }> = {
  notice:     { label: 'AKTU Notice',            icon: '📢', color: '#1d4ed8', bg: '#eff6ff' },
  exam:       { label: 'Exam Schedule',          icon: '🗓️', color: '#b45309', bg: '#fffbeb' },
  results:    { label: 'Results & Admit Card',   icon: '🏆', color: '#047857', bg: '#ecfdf5' },
  scholarship:{ label: 'Scholarship & Admission',icon: '🎓', color: '#7c3aed', bg: '#f5f3ff' },
}

const inp: React.CSSProperties = {
  width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
  fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff',
}

const TABLE_TEMPLATE = `<h3>📋 Important Dates</h3>
<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
<thead><tr style="background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;">
<th style="padding:12px;border:1px solid #ddd;">Event</th>
<th style="padding:12px;border:1px solid #ddd;">Date</th>
<th style="padding:12px;border:1px solid #ddd;">Link</th>
</tr></thead>
<tbody>
<tr><td style="padding:10px;border:1px solid #ddd;">Notification Released</td><td style="padding:10px;border:1px solid #ddd;">15 Jan 2026</td><td style="padding:10px;border:1px solid #ddd;"><a href="#">Official Site</a></td></tr>
<tr style="background:#f8fafc;"><td style="padding:10px;border:1px solid #ddd;">Last Date</td><td style="padding:10px;border:1px solid #ddd;">30 Jan 2026</td><td style="padding:10px;border:1px solid #ddd;"><a href="#">Apply Now</a></td></tr>
</tbody></table>

<h3>📊 Quick Info</h3>
<div style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0;">
<div style="flex:1;min-width:140px;background:linear-gradient(135deg,#eff6ff,#dbeafe);border-radius:12px;padding:16px;text-align:center;">
<div style="font-size:26px;font-weight:900;color:#2563eb;">500+</div>
<div style="font-size:12px;color:#475569;font-weight:600;">Students Eligible</div></div>
<div style="flex:1;min-width:140px;background:linear-gradient(135deg,#ecfdf5,#d1fae5);border-radius:12px;padding:16px;text-align:center;">
<div style="font-size:26px;font-weight:900;color:#059669;">₹50,000</div>
<div style="font-size:12px;color:#475569;font-weight:600;">Max Scholarship</div></div>
</div>`

function buildStandaloneHtml(title: string, content: string): string {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title.replace(/</g,'&lt;')} — CampusDeskAKTU</title>
<style>
body{font-family:ui-sans-serif,system-ui,sans-serif;max-width:820px;margin:40px auto;padding:0 20px;color:#1e293b;line-height:1.7;font-size:15px}
h1{font-size:26px;color:#0f172a}h2{font-size:20px}h3{font-size:16px;margin-top:28px}
table{font-size:14px}a{color:#2563eb}
.banner{background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;padding:20px 28px;border-radius:14px;margin-bottom:28px}
.banner small{opacity:.85}.footer{margin-top:48px;padding-top:16px;border-top:1px solid #e2e8f0;font-size:12px;color:#94a3b8;text-align:center}
@media print{body{margin:0}}
</style></head><body>
<div class="banner"><strong>${title.replace(/</g,'&lt;')}</strong><br><small>CampusDeskAKTU — AKTU Updates & Announcements</small></div>
${content}
<div class="footer">© ${new Date().getFullYear()} CampusDeskAKTU · campusdeskaktu.online · For official details always check aktu.org</div>
</body></html>`
}

export default function NoticesManager() {
  const [notices, setNotices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [editing, setEditing] = useState<any | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [tab, setTab] = useState<'edit' | 'preview'>('edit')

  // form state
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('notice')
  const [excerpt, setExcerpt] = useState('')
  const [contentHtml, setContentHtml] = useState('')
  const [isPublished, setIsPublished] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  async function load() {
    setLoading(true)
    try {
      const r = await fetch('/api/superadmin/notices')
      const j = await r.json()
      setNotices(j.notices || [])
    } catch {} finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  function resetForm() {
    setEditing(null); setTitle(''); setCategory('notice'); setExcerpt('')
    setContentHtml(''); setIsPublished(false); setMsg(''); setTab('edit')
  }

  function startEdit(n: any) {
    setEditing(n); setTitle(n.title); setCategory(n.category)
    setExcerpt(n.excerpt || ''); setContentHtml(n.content_html || '')
    setIsPublished(!!n.is_published); setShowForm(true); setMsg(''); setTab('edit')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save() {
    if (!title.trim() || !contentHtml.trim()) { setMsg('⚠️ Title and HTML content are required'); return }
    setSaving(true); setMsg('')
    try {
      const url = editing ? `/api/superadmin/notices/${editing.id}` : '/api/superadmin/notices'
      const method = editing ? 'PUT' : 'POST'
      const r = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, excerpt, content_html: contentHtml, is_published: isPublished }),
      })
      const j = await r.json()
      if (!r.ok) { setMsg(j.error || 'Failed to save'); return }
      setMsg(editing ? '✅ Notice updated' : '✅ Notice created')
      setShowForm(false); resetForm(); load()
    } catch (e: any) { setMsg(e.message || 'Failed') } finally { setSaving(false) }
  }

  async function togglePublish(n: any) {
    await fetch(`/api/superadmin/notices/${n.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_published: !n.is_published }),
    })
    load()
  }

  async function remove(n: any) {
    if (!confirm(`Delete "${n.title}"? This cannot be undone.`)) return
    await fetch(`/api/superadmin/notices/${n.id}`, { method: 'DELETE' })
    load()
  }

  async function shortenLink(n: any) {
    if (!confirm(`Shorten the public link for "${n.title}"?\n\nOld URL (${n.slug}) will stop working.`)) return
    const r = await fetch(`/api/superadmin/notices/${n.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ regen_slug: true }),
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) { setMsg(j.error || 'Failed to shorten link'); return }
    load()
  }

  function downloadHtml(n: any) {
    const html = buildStandaloneHtml(n.title, n.content_html || '')
    const blob = new Blob([html], { type: 'text/html' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${(n.slug || 'notice').replace(/[^a-z0-9-]/g, '-')}.html`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function importHtmlFile(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      // strip the wrapper if it's one of our standalone exports — keep inner body content
      const m = text.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
      setContentHtml(m ? m[1] : text)
      setMsg('📥 HTML imported — review and save')
    }
    reader.readAsText(file)
  }

  const filtered = filter === 'all' ? notices : notices.filter(n => n.category === filter)

  return (
    <div style={{ padding: '32px 28px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: 0 }}>📢 Notices & Announcements</h1>
          <p style={{ color: '#64748b', fontSize: 14, margin: '6px 0 0' }}>AKTU notices, exam schedules, results, scholarships — rich HTML content</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true) }}
          style={{ padding: '11px 22px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 11, cursor: 'pointer' }}>
          + New Notice
        </button>
      </div>

      {/* Category filter */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {[['all','All'], ...Object.entries(CATS).map(([k,v]) => [k, v.label] as [string,string])].map(([k,l]) => (
          <button key={k} onClick={() => setFilter(k)} style={{
            padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            border: '1.5px solid', borderColor: filter === k ? '#2563eb' : '#e2e8f0',
            background: filter === k ? '#eff6ff' : '#fff', color: filter === k ? '#2563eb' : '#64748b',
          }}>{l}</button>
        ))}
      </div>

      {/* Editor */}
      {showForm && (
        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #e2e8f0', padding: 24, marginBottom: 28 }}>
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            {(['edit','preview'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)} style={{
                padding: '8px 18px', borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', border: 'none',
                background: tab === t ? '#0f172a' : '#f1f5f9', color: tab === t ? '#fff' : '#64748b',
              }}>{t === 'edit' ? '✏️ HTML Editor' : '👁️ Live Preview'}</button>
            ))}
          </div>

          {tab === 'edit' ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>TITLE *</label>
                  <input style={inp} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. AKTU December 2025 Exam Date Sheet Released" />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>CATEGORY</label>
                  <select style={inp} value={category} onChange={e => setCategory(e.target.value)}>
                    {Object.entries(CATS).map(([k,v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b', display: 'block', marginBottom: 6 }}>EXCERPT (shown in listings)</label>
                <input style={inp} value={excerpt} onChange={e => setExcerpt(e.target.value)} placeholder="Short summary for cards and SEO…" />
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>CONTENT (HTML — tables, colors, charts supported) *</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => fileRef.current?.click()} style={{ fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer' }}>📂 Import .html</button>
                    <button onClick={() => setContentHtml(p => p + '\n' + TABLE_TEMPLATE)} style={{ fontSize: 12, fontWeight: 600, padding: '5px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer' }}>📋 Insert table template</button>
                    <input ref={fileRef} type="file" accept=".html,.htm" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && importHtmlFile(e.target.files[0])} />
                  </div>
                </div>
                <textarea
                  value={contentHtml}
                  onChange={e => setContentHtml(e.target.value)}
                  rows={18}
                  placeholder={'Paste or write HTML here.\n\nExamples:\n<h2>Section Title</h2>\n<table style="width:100%;border-collapse:collapse">…</table>\n<div style="background:#eff6ff;padding:16px;border-radius:12px">Callout box</div>\n<img src="https://…chart.png" style="max-width:100%">'}
                  style={{ ...inp, fontFamily: 'ui-monospace,monospace', fontSize: 13, lineHeight: 1.6, resize: 'vertical' }}
                />
                <p style={{ fontSize: 11, color: '#94a3b8', margin: '6px 0 0' }}>Supports: tables, inline styles/colors, lists, images, inline SVG charts. Scripts are stripped on public pages.</p>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                <input type="checkbox" checked={isPublished} onChange={e => setIsPublished(e.target.checked)} style={{ width: 16, height: 16 }} />
                Published — visible on the public site
              </label>
            </div>
          ) : (
            <div style={{ border: '1.5px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ background: '#f8fafc', padding: '10px 16px', fontSize: 12, fontWeight: 700, color: '#64748b', borderBottom: '1px solid #e2e8f0' }}>
                Preview — {CATS[category]?.label}
              </div>
              <iframe
                sandbox=""
                srcDoc={`<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:ui-sans-serif,system-ui;max-width:760px;margin:24px auto;padding:0 20px;color:#1e293b;line-height:1.7}table{font-size:14px;border-collapse:collapse;width:100%}img{max-width:100%}a{color:#2563eb}</style></head><body>${contentHtml || '<p style="color:#94a3b8">Nothing to preview</p>'}</body></html>`}
                style={{ width: '100%', minHeight: 480, border: 'none', background: '#fff' }}
                title="Preview"
              />
            </div>
          )}

          {msg && <div style={{ marginTop: 14, fontSize: 13, fontWeight: 600, color: msg.startsWith('✅') || msg.startsWith('📥') ? '#059669' : '#dc2626' }}>{msg}</div>}

          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button onClick={save} disabled={saving} style={{ padding: '11px 26px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 14, border: 'none', borderRadius: 11, cursor: 'pointer', opacity: saving ? 0.6 : 1 }}>
              {saving ? 'Saving…' : editing ? '💾 Update Notice' : '🚀 Publish Notice'}
            </button>
            <button onClick={() => { setShowForm(false); resetForm() }} style={{ padding: '11px 22px', background: '#f1f5f9', color: '#475569', fontWeight: 600, fontSize: 14, border: 'none', borderRadius: 11, cursor: 'pointer' }}>
              Cancel
            </button>
            {editing && (
              <button onClick={() => downloadHtml({ ...editing, title, content_html: contentHtml })}
                style={{ padding: '11px 22px', background: '#fff', color: '#2563eb', fontWeight: 700, fontSize: 14, border: '1.5px solid #bfdbfe', borderRadius: 11, cursor: 'pointer' }}>
                ⬇️ Download HTML
              </button>
            )}
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>Loading…</div>
      ) : filtered.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: '56px 24px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 44, marginBottom: 12 }}>📢</div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>No notices yet</h3>
          <p style={{ color: '#64748b', fontSize: 14 }}>Create your first AKTU notice, exam schedule or result announcement.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.map(n => {
            const c = CATS[n.category] || CATS.notice
            return (
              <div key={n.id} style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #f1f5f9', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ width: 42, height: 42, borderRadius: 12, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>{c.icon}</div>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 15 }}>{n.title}</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 3, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                    <span style={{ color: c.color, fontWeight: 700 }}>{c.label}</span>
                    <span>👁 {n.views || 0}</span>
                    <span>{n.is_published ? `Published ${n.published_at ? new Date(n.published_at).toLocaleDateString('en-IN') : ''}` : 'Draft'}</span>
                    <span>Edited {n.updated_at ? new Date(n.updated_at).toLocaleDateString('en-IN') : '—'}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {n.is_published && <a href={`/notices/${n.slug}`} target="_blank" style={{ fontSize: 12, fontWeight: 700, color: '#2563eb', textDecoration: 'none', padding: '7px 12px', border: '1px solid #bfdbfe', borderRadius: 8 }}>View ↗</a>}
                  <button onClick={() => startEdit(n)} style={{ fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer' }}>✏️ Edit</button>
                  <button onClick={() => togglePublish(n)} style={{ fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', background: n.is_published ? '#fef2f2' : '#ecfdf5', color: n.is_published ? '#dc2626' : '#059669' }}>
                    {n.is_published ? 'Unpublish' : 'Publish'}
                  </button>
                  <button onClick={() => shortenLink(n)} title="Generate a shorter public URL" style={{ fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', cursor: 'pointer' }}>🔗 Shorten</button>
                  <button onClick={() => downloadHtml(n)} style={{ fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#2563eb', cursor: 'pointer' }}>⬇️ HTML</button>
                  <button onClick={() => remove(n)} style={{ fontSize: 12, fontWeight: 700, padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', background: '#fef2f2', color: '#dc2626' }}>🗑</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
