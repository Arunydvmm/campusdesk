'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { formatDateTime } from '@/lib/datetime'

interface Ad {
  id: string
  title: string
  description: string | null
  image_url: string | null
  ad_code: string | null
  ad_network: string | null
  destination_url: string | null
  placement: string
  priority: number
  start_date: string | null
  end_date: string | null
  is_active: boolean
  impressions: number
  clicks: number
  created_at: string
}

const PLACEMENTS: { value: string; label: string; live: boolean }[] = [
  { value: 'homepage_top',      label: 'Homepage — Top banner',     live: true },
  { value: 'homepage_bottom',   label: 'Homepage — Bottom banner',  live: true },
  { value: 'resource_sidebar',  label: 'Resource page — Sidebar',   live: true },
  { value: 'resource_bottom',   label: 'Resource page — Bottom',    live: true },
  { value: 'homepage_sidebar',  label: 'Homepage — Sidebar',        live: false },
  { value: 'in_content',        label: 'In-content',                live: false },
]

const emptyForm = {
  title: '', description: '', image_url: '', ad_code: '', ad_network: '', destination_url: '',
  adType: 'image' as 'image' | 'code',
  placement: 'homepage_top', priority: 0,
  start_date: '', end_date: '', is_active: true,
}

const inp: any = { width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' }
const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

export default function AdsClient() {
  const [ads, setAds] = useState<Ad[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const [imgUploading, setImgUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/superadmin/ads')
      const data = await res.json()
      setAds(Array.isArray(data) ? data : [])
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setMsg(null)
  }

  function editAd(ad: Ad) {
    setEditingId(ad.id)
    setForm({
      title: ad.title,
      description: ad.description || '',
      image_url: ad.image_url || '',
      ad_code: ad.ad_code || '',
      ad_network: ad.ad_network || '',
      adType: ad.ad_code ? 'code' : 'image',
      destination_url: ad.destination_url || '',
      placement: ad.placement,
      priority: ad.priority || 0,
      start_date: ad.start_date ? ad.start_date.slice(0, 16) : '',
      end_date: ad.end_date ? ad.end_date.slice(0, 16) : '',
      is_active: ad.is_active,
    })
    setMsg(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function uploadImage(file: File) {
    setImgUploading(true)
    setMsg(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/superadmin/ads/image', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Image upload failed', ok: false }); return }
      setForm(f => ({ ...f, image_url: json.imageUrl }))
      setMsg({ text: 'Image uploaded', ok: true })
    } catch (e: any) {
      setMsg({ text: e.message || 'Image upload failed', ok: false })
    } finally {
      setImgUploading(false)
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMsg(null)
    const payload = {
      title: form.title,
      description: form.description,
      image_url: form.adType === 'image' ? form.image_url : null,
      ad_code: form.adType === 'code' ? form.ad_code : null,
      ad_network: form.adType === 'code' ? form.ad_network : null,
      destination_url: form.destination_url,
      placement: form.placement,
      priority: Number(form.priority) || 0,
      start_date: form.start_date ? new Date(form.start_date).toISOString() : null,
      end_date: form.end_date ? new Date(form.end_date).toISOString() : null,
      is_active: form.is_active,
    }
    try {
      const res = await fetch(editingId ? `/api/superadmin/ads/${editingId}` : '/api/superadmin/ads', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) { setMsg({ text: json.error || 'Save failed', ok: false }); return }
      setMsg({ text: editingId ? 'Ad updated' : 'Ad created', ok: true })
      resetForm()
      load()
    } catch (e: any) {
      setMsg({ text: e.message || 'Save failed', ok: false })
    } finally {
      setSaving(false)
    }
  }

  async function toggle(ad: Ad) {
    const res = await fetch(`/api/superadmin/ads/${ad.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !ad.is_active }),
    })
    if (res.ok) load()
  }

  async function remove(ad: Ad) {
    if (!confirm(`Delete ad "${ad.title}"? This cannot be undone.`)) return
    const res = await fetch(`/api/superadmin/ads/${ad.id}`, { method: 'DELETE' })
    if (res.ok) { setMsg({ text: 'Ad deleted', ok: true }); load() }
    else { const j = await res.json().catch(() => ({})); setMsg({ text: j.error || 'Delete failed', ok: false }) }
  }

  const placementLabel = (p: string) => PLACEMENTS.find(x => x.value === p)?.label || p

  return (
    <div>
      <Link href="/superadmin" style={{ color: '#7c3aed', textDecoration: 'none', fontSize: 14, fontWeight: 600 }}>← Dashboard</Link>

      <div style={{ margin: '24px 0 32px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, color: '#0f172a', margin: 0 }}>📢 Ad Management</h1>
        <p style={{ color: '#64748b', marginTop: 4 }}>Create and manage banner ads shown across the site</p>
      </div>

      {msg && (
        <div style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, fontSize: 14, fontWeight: 600, background: msg.ok ? '#f0fdf4' : '#fef2f2', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}`, color: msg.ok ? '#14532d' : '#dc2626' }}>
          {msg.text}
        </div>
      )}

      {/* Create / Edit form */}
      <form onSubmit={save} style={{ background: '#fff', borderRadius: 16, border: '1px solid #e2e8f0', padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 20px' }}>
          {editingId ? '✏️ Edit Ad' : '➕ New Ad'}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={lbl}>Title *</label>
            <input style={inp} required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Weekend Crash Course — 50% Off" />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={lbl}>Ad Type</label>
            <div style={{ display: 'flex', gap: 12 }}>
              {([['image', '🖼️ Image Banner', 'Upload your own banner image'], ['code', '📟 Ad Network Code', 'Paste AdSense / Adsterra / PropellerAds code']] as const).map(([v, l, d]) => (
                <button key={v} type="button" onClick={() => setForm(f => ({ ...f, adType: v }))}
                  style={{ flex: 1, padding: '12px 16px', borderRadius: 10, cursor: 'pointer', textAlign: 'left', border: form.adType === v ? '2px solid #7c3aed' : '1.5px solid #e2e8f0', background: form.adType === v ? '#f5f3ff' : '#fff' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{l}</div>
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>{d}</div>
                </button>
              ))}
            </div>
          </div>

          {form.adType === 'image' ? (
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>Ad Image *</label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={e => { const f = e.target.files?.[0]; if (f) uploadImage(f) }}
                  style={{ ...inp, padding: '8px' }}
                  disabled={imgUploading || saving}
                />
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>PNG, JPG, WebP or GIF — max 5MB. Recommended: wide banner ~1200×300.</div>
              </div>
              {form.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.image_url} alt="Ad preview" style={{ maxWidth: 280, maxHeight: 90, borderRadius: 8, border: '1px solid #e2e8f0', objectFit: 'cover' }} />
              )}
            </div>
            {imgUploading && <div style={{ fontSize: 12, color: '#7c3aed', marginTop: 4 }}>Uploading image…</div>}
          </div>
          ) : (
            <>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={lbl}>Ad Network Code *</label>
                <textarea
                  style={{ ...inp, fontFamily: 'monospace', fontSize: 12, minHeight: 110, resize: 'vertical' }}
                  required={form.adType === 'code'}
                  value={form.ad_code}
                  onChange={e => setForm(f => ({ ...f, ad_code: e.target.value }))}
                  placeholder={'<!-- Example: Google AdSense ad unit -->\n<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXX" data-ad-slot="XXXX" data-ad-format="auto" data-full-width-responsive="true"></ins>\n<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>'}
                />
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  Paste the full embed code from your ad network (AdSense ad unit, Adsterra, PropellerAds, Media.net…). Scripts are executed automatically on the page.
                </div>
              </div>
              <div>
                <label style={lbl}>Ad Network <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional label)</span></label>
                <input style={inp} value={form.ad_network} onChange={e => setForm(f => ({ ...f, ad_network: e.target.value }))} placeholder="e.g. Google AdSense, Adsterra" />
              </div>
            </>
          )}

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={lbl}>Destination URL {form.adType === 'image' ? '*' : <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional — code ads link themselves)</span>}</label>
            <input style={inp} required={form.adType === 'image'} type="url" value={form.destination_url} onChange={e => setForm(f => ({ ...f, destination_url: e.target.value }))} placeholder="https://example.com/landing-page" />
          </div>

          <div>
            <label style={lbl}>Placement</label>
            <select style={{ ...inp, cursor: 'pointer' }} value={form.placement} onChange={e => setForm(f => ({ ...f, placement: e.target.value }))}>
              {PLACEMENTS.map(p => <option key={p.value} value={p.value}>{p.label}{p.live ? '' : ' (not live yet)'}</option>)}
            </select>
          </div>

          <div>
            <label style={lbl}>Priority (higher = shown first)</label>
            <input style={inp} type="number" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: Number(e.target.value) }))} />
          </div>

          <div>
            <label style={lbl}>Start date <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
            <input style={inp} type="datetime-local" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
          </div>

          <div>
            <label style={lbl}>End date <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
            <input style={inp} type="datetime-local" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 22 }}>
            <input type="checkbox" id="ad-active" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} />
            <label htmlFor="ad-active" style={{ fontSize: 14, fontWeight: 600, color: '#374151', cursor: 'pointer' }}>Active</label>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={lbl}>Description <span style={{ fontWeight: 400, color: '#94a3b8' }}>(internal notes, optional)</span></label>
            <input style={inp} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Internal note about this campaign" />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
          <button type="submit" disabled={saving || imgUploading}
            style={{ padding: '12px 28px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.7 : 1 }}>
            {saving ? 'Saving…' : editingId ? 'Update Ad' : 'Create Ad'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}
              style={{ padding: '12px 24px', background: '#f1f5f9', color: '#475569', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Ads list */}
      <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', margin: '0 0 16px' }}>All Ads ({ads.length})</h2>
      {loading ? (
        <div style={{ padding: 40, color: '#94a3b8', textAlign: 'center' }}>Loading…</div>
      ) : ads.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#94a3b8', border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}>
          No ads yet — create your first one above.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {ads.map(ad => (
            <div key={ad.id} style={{ background: '#fff', borderRadius: 14, border: '1px solid #e2e8f0', padding: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              {ad.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={ad.image_url} alt={ad.title} style={{ width: 120, height: 60, objectFit: 'cover', borderRadius: 8, border: '1px solid #f1f5f9', flexShrink: 0 }} />
              ) : (
                <div style={{ width: 120, height: 60, borderRadius: 8, border: '1px solid #e2e8f0', background: '#f5f3ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>📟</div>
              )}
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
                  {ad.title}
                  {ad.ad_code && (
                    <span style={{ marginLeft: 8, padding: '2px 8px', borderRadius: 999, fontSize: 10, fontWeight: 700, background: '#f5f3ff', color: '#7c3aed', verticalAlign: 'middle' }}>
                      {ad.ad_network || 'Code ad'}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {placementLabel(ad.placement)} · Priority {ad.priority}
                  {ad.start_date && ` · from ${formatDateTime(ad.start_date)}`}
                  {ad.end_date && ` · until ${formatDateTime(ad.end_date)}`}
                </div>
                {!ad.ad_code && (
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 420 }}>
                    → {ad.destination_url}
                  </div>
                )}
                <div style={{ fontSize: 12, marginTop: 4, display: 'flex', gap: 14 }}>
                  <span style={{ color: '#2563eb', fontWeight: 700 }}>👁 {ad.impressions || 0} impressions</span>
                  <span style={{ color: '#16a34a', fontWeight: 700 }}>🖱 {ad.clicks || 0} clicks</span>
                  {ad.clicks > 0 && <span style={{ color: '#64748b' }}>({((ad.clicks / ad.impressions) * 100).toFixed(1)}% CTR)</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 11, fontWeight: 700, background: ad.is_active ? '#dcfce7' : '#f1f5f9', color: ad.is_active ? '#16a34a' : '#64748b' }}>
                  {ad.is_active ? 'Active' : 'Paused'}
                </span>
                <button onClick={() => editAd(ad)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>Edit</button>
                <button onClick={() => toggle(ad)} style={{ padding: '6px 14px', borderRadius: 8, border: 'none', background: ad.is_active ? '#fef3c7' : '#dcfce7', color: ad.is_active ? '#92400e' : '#16a34a', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                  {ad.is_active ? 'Pause' : 'Activate'}
                </button>
                <button onClick={() => remove(ad)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid #fecaca', background: '#fff', color: '#dc2626', fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
