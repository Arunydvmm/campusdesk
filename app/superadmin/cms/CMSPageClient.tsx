'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatDate } from '@/lib/datetime'

const PAGE_TYPES = ['home', 'about', 'faq', 'announcement', 'privacy', 'terms', 'contact']
const SECTION_KEYS = {
  home: ['hero', 'features', 'stats', 'cta', 'faq', 'privacy', 'hero_image', 'hero_overlay'],
  about: ['intro', 'team', 'mission'],
  faq: ['general', 'technical', 'account'],
  announcement: ['latest', 'important'],
  privacy: ['header', 'info-we-collect', 'how-we-use', 'data-storage', 'cookies', 'third-party', 'file-storage', 'your-rights', 'changes', 'contact'],
  terms: ['header', 'acceptance', 'about', 'free-access', 'accounts', 'acceptable-use', 'content', 'disclaimer', 'liability', 'changes', 'contact'],
  contact: ['header', 'channels', 'faq'],
}

export default function CMSPageClient({ pages: initialPages }: { pages: any[] }) {
  const [pages, setPages] = useState(initialPages)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ page_type: 'home', section_key: 'hero', title: '', content: '' })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [heroImage, setHeroImage] = useState<string | null>(null)
  const [heroFile, setHeroFile] = useState<File | null>(null)
  const [heroLoading, setHeroLoading] = useState(false)
  const [overlay, setOverlay] = useState<number>(0.6)
  const [overlaySaving, setOverlaySaving] = useState(false)
  const [favicon, setFavicon] = useState<string | null>(null)
  const [faviconFile, setFaviconFile] = useState<File | null>(null)
  const [faviconLoading, setFaviconLoading] = useState(false)
  const router = useRouter()

  // Load current hero image + overlay opacity + favicon
  useEffect(() => {
    fetch('/api/cms/hero-image')
      .then(r => r.json())
      .then(j => { if (j.imageUrl) setHeroImage(j.imageUrl) })
      .catch(() => {})
    fetch('/api/cms/hero-overlay')
      .then(r => r.json())
      .then(j => { if (typeof j.opacity === 'number') setOverlay(j.opacity) })
      .catch(() => {})
    fetch('/api/cms/favicon')
      .then(r => r.json())
      .then(j => { if (j.faviconUrl) setFavicon(j.faviconUrl) })
      .catch(() => {})
  }, [])

  async function saveOverlay() {
    setOverlaySaving(true); setMsg(null)
    try {
      const res = await fetch('/api/cms/hero-overlay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opacity: overlay }),
      })
      const json = await res.json()
      if (res.ok) {
        setMsg({ text: `✅ Hero overlay opacity set to ${overlay}`, ok: true })
        router.refresh()
      } else {
        setMsg({ text: json.error || 'Failed to save opacity', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setOverlaySaving(false) }
  }

  async function uploadHeroImage() {
    if (!heroFile) return
    setHeroLoading(true); setMsg(null)
    try {
      const fd = new FormData()
      fd.append('file', heroFile)
      const res = await fetch('/api/cms/hero-image', { method: 'POST', body: fd })
      const json = await res.json()
      if (res.ok) {
        setHeroImage(json.imageUrl)
        setHeroFile(null)
        setMsg({ text: '✅ Hero image updated!', ok: true })
        router.refresh()
      } else {
        setMsg({ text: json.error || 'Upload failed', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setHeroLoading(false) }
  }

  async function uploadFavicon() {
    if (!faviconFile) return
    setFaviconLoading(true); setMsg(null)
    try {
      const fd = new FormData()
      fd.append('file', faviconFile)
      const res = await fetch('/api/cms/favicon', { method: 'POST', body: fd })
      const json = await res.json()
      if (res.ok) {
        setFavicon(json.faviconUrl)
        setFaviconFile(null)
        setMsg({ text: '✅ Favicon updated!', ok: true })
        router.refresh()
      } else {
        setMsg({ text: json.error || 'Upload failed', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setFaviconLoading(false) }
  }

  async function addContent() {
    setLoading(true); setMsg(null)
    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page_type:   form.page_type,
          section_key: form.section_key,
          title:       form.title || form.section_key,
          content:     form.content || '',
          is_published: false,
        })
      })
      const json = await res.json()
      if (res.ok) {
        setMsg({ text: 'Content created!', ok: true })
        setShowAdd(false)
        setPages([...pages, json.data])
        setForm({ page_type: 'home', section_key: 'hero', title: '', content: '' })
      } else {
        setMsg({ text: json.error || 'Failed', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setLoading(false) }
  }

  async function seedDefaults() {
    setLoading(true); setMsg(null)
    try {
      const res = await fetch('/api/cms/seed', { method: 'POST' })
      const json = await res.json()
      if (res.ok) {
        setMsg({ text: `✅ Created ${json.count} default CMS entries`, ok: true })
        router.refresh()
      } else {
        setMsg({ text: json.error || 'Seed failed', ok: false })
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false })
    } finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1100, margin: '0 auto', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '24px 0 20px', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📝 CMS</h1>
          <p style={{ color: '#64748b', marginTop: 4 }}>Manage website pages and content sections</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={seedDefaults} disabled={loading}
            title="Creates any missing default sections (existing content is never overwritten)"
            style={{ padding: '10px 18px', background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: loading ? 'not-allowed' : 'pointer' }}>
            🌱 Seed Defaults
          </button>
          <button onClick={() => setShowAdd(true)}
            style={{ padding: '10px 20px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            + Add Section
          </button>
        </div>
      </div>

      {msg && (
        <div style={{ padding: '12px 16px', borderRadius: 10, marginBottom: 20, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>
          {msg.ok ? '✅' : '❌'} {msg.text}
        </div>
      )}

      {/* Hero Image Manager */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>🖼️ Homepage Hero Image</h2>
        <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 16px' }}>
          Upload a background image for the homepage hero (text is overlaid on top). Recommended: <strong>wide landscape, e.g. 1920 × 1080 px</strong> (PNG, JPG, WebP, SVG or GIF, max 5MB).
        </p>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 180, height: 154, borderRadius: 12, overflow: 'hidden', border: '1.5px solid #e2e8f0', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {heroImage ? (
              <img src={heroImage} alt="Current hero" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: 12, color: '#94a3b8' }}>Default illustration</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
              onChange={e => setHeroFile(e.target.files?.[0] || null)}
              style={{ fontSize: 13 }}
            />
            <button
              onClick={uploadHeroImage}
              disabled={!heroFile || heroLoading}
              style={{ padding: '10px 20px', background: heroFile ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#e2e8f0', color: heroFile ? '#fff' : '#94a3b8', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: heroFile ? 'pointer' : 'not-allowed' }}
            >
              {heroLoading ? 'Uploading…' : 'Upload'}
            </button>
            {heroFile && <span style={{ fontSize: 12, color: '#64748b' }}>{heroFile.name} ({(heroFile.size / 1024).toFixed(0)} KB)</span>}
          </div>
        </div>
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' as any }}>
            <label style={{ fontSize: 13, fontWeight: 700, color: '#374151', whiteSpace: 'nowrap' }}>
              Overlay opacity: <b style={{ color: '#7c3aed' }}>{overlay.toFixed(2)}</b>
            </label>
            <input
              type="range" min={0} max={1} step={0.05} value={overlay}
              onChange={e => setOverlay(parseFloat(e.target.value))}
              style={{ flex: 1, minWidth: 180, accentColor: '#7c3aed' }}
            />
            <span style={{ fontSize: 11, color: '#94a3b8' }}>0 = image fully visible · 1 = fully covered</span>
            <button
              onClick={saveOverlay}
              disabled={overlaySaving}
              style={{ padding: '8px 18px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: overlaySaving ? 'wait' : 'pointer', opacity: overlaySaving ? 0.7 : 1 }}
            >
              {overlaySaving ? 'Saving…' : 'Save Opacity'}
            </button>
          </div>
        </div>
      </div>

      {/* Favicon Manager */}
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>🖼️ Website Favicon</h2>
        <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 16px' }}>
          Upload a favicon for your website (shown in browser tabs). Recommended: <strong>32×32 or 64×64 px</strong> (ICO, PNG or SVG, max 1MB).
        </p>
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ width: 80, height: 80, borderRadius: 12, overflow: 'hidden', border: '1.5px solid #e2e8f0', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {favicon ? (
              <img src={favicon} alt="Current favicon" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <span style={{ fontSize: 12, color: '#94a3b8' }}>Default</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
            <input
              type="file"
              accept="image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml"
              onChange={e => setFaviconFile(e.target.files?.[0] || null)}
              style={{ fontSize: 13 }}
            />
            <button
              onClick={uploadFavicon}
              disabled={!faviconFile || faviconLoading}
              style={{ padding: '10px 20px', background: faviconFile ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#e2e8f0', color: faviconFile ? '#fff' : '#94a3b8', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: faviconFile ? 'pointer' : 'not-allowed' }}
            >
              {faviconLoading ? 'Uploading…' : 'Upload'}
            </button>
            {faviconFile && <span style={{ fontSize: 12, color: '#64748b' }}>{faviconFile.name} ({(faviconFile.size / 1024).toFixed(0)} KB)</span>}
          </div>
        </div>
      </div>

      {/* Group by page_type */}
      {pages.length === 0 ? (
        <div style={{ background: '#fff', borderRadius: 16, padding: 56, textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>📝</div>
          <h3 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 8px' }}>No CMS content yet</h3>
          <p style={{ color: '#64748b', fontSize: 15, marginBottom: 24 }}>
            Click <strong>"Seed Default Content"</strong> to create starter entries, or add sections manually.
          </p>
        </div>
      ) : (
        PAGE_TYPES.map(pageType => {
          const typeParts = pages.filter(p => p.page_type === pageType)
          if (typeParts.length === 0) return null
          return (
            <div key={pageType} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', marginBottom: 20 }}>
              <div style={{ padding: '16px 24px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: 0, textTransform: 'capitalize' as any }}>
                  {pageType === 'home' ? '🏠' : pageType === 'about' ? 'ℹ️' : pageType === 'faq' ? '❓' : '📢'} {pageType.charAt(0).toUpperCase() + pageType.slice(1)} Page
                </h2>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{typeParts.length} section{typeParts.length !== 1 ? 's' : ''}</span>
              </div>
              {typeParts.map((p, i) => (
                <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderTop: i === 0 ? 'none' : '1px solid #f8fafc', gap: 12, flexWrap: 'wrap' as any }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 14 }}>{p.title || p.section_key}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2, fontFamily: 'monospace' }}>{p.section_key}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: p.is_published ? '#dcfce7' : '#fef9c3', color: p.is_published ? '#16a34a' : '#ca8a04' }}>
                      {p.is_published ? '● Published' : '○ Draft'}
                    </span>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>{formatDate(p.updated_at)}</span>
                    <Link href={'/superadmin/cms/' + p.id} style={{ padding: '6px 14px', background: '#eff6ff', color: '#3b82f6', borderRadius: 8, fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )
        })
      )}

      {/* Add Section Modal */}
      {showAdd && (
        <div style={{ position: 'fixed' as any, inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 24 }}
          onClick={e => e.target === e.currentTarget && setShowAdd(false)}>
          <div style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 480, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: '0 0 24px' }}>Add Content Section</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={lbl}>Page</label>
                <select value={form.page_type} onChange={e => setForm({ ...form, page_type: e.target.value, section_key: (SECTION_KEYS as any)[e.target.value]?.[0] || '' })}
                  style={{ ...inp, cursor: 'pointer' }}>
                  {PAGE_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label style={lbl}>Section Key</label>
                <input value={form.section_key} onChange={e => setForm({ ...form, section_key: e.target.value })} placeholder="e.g. hero, features" style={inp} />
              </div>
              <div>
                <label style={lbl}>Title</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Section title" style={inp} />
              </div>
              <div>
                <label style={lbl}>Content (plain text)</label>
                <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={4} placeholder="Enter content..." style={{ ...inp, resize: 'vertical' as any }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
              <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: 12, background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
              <button onClick={addContent} disabled={loading || !form.section_key}
                style={{ flex: 1, padding: 12, background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: (loading || !form.section_key) ? 'not-allowed' : 'pointer', opacity: (loading || !form.section_key) ? 0.6 : 1 }}>
                {loading ? 'Creating…' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
