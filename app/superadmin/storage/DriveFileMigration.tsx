'use client'

import { useEffect, useState } from 'react'

type Item = {
  id: string
  title: string
  fileId: string
  location: string | null
  locationError: string | null
  target: string
}

export default function DriveFileMigration() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [driveConfigured, setDriveConfigured] = useState(false)
  const [moving, setMoving] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [movingAll, setMovingAll] = useState(false)

  async function load() {
    try {
      const res = await fetch('/api/superadmin/migrate-drive')
      const json = await res.json()
      if (res.ok) {
        setItems(json.items || [])
        setDriveConfigured(!!json.driveConfigured)
      } else {
        setItems([])
      }
    } catch {
      setItems([])
    }
  }

  useEffect(() => { load() }, [])

  async function moveOne(id: string) {
    setMoving(id)
    setErrors(prev => { const n = { ...prev }; delete n[id]; return n })
    try {
      const res = await fetch('/api/superadmin/migrate-drive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId: id }),
      })
      const json = await res.json()
      if (res.ok && json.success) {
        setDone(prev => new Set(prev).add(id))
        setItems(prev => prev?.filter(i => i.id !== id) ?? null)
      } else {
        setErrors(prev => ({ ...prev, [id]: json.error || 'Move failed' }))
      }
    } catch (e: any) {
      setErrors(prev => ({ ...prev, [id]: e.message || 'Move failed' }))
    } finally {
      setMoving(null)
    }
  }

  async function moveAll() {
    if (!items?.length) return
    setMovingAll(true)
    for (const item of items) {
      if (done.has(item.id)) continue
      await moveOne(item.id)
    }
    setMovingAll(false)
  }

  if (items === null) {
    return (
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, marginTop: 24 }}>
        <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading Drive files…</div>
      </div>
    )
  }

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, marginTop: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>📁 Reorganize Drive files</h2>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
            {items.length === 0
              ? 'No Drive-hosted files found 🎉'
              : `${items.length} file${items.length === 1 ? '' : 's'} on Google Drive — move them into the academic folder structure`}
          </p>
        </div>
        {items.length > 0 && (
          <button
            onClick={moveAll}
            disabled={movingAll || !driveConfigured}
            style={{
              padding: '10px 20px', borderRadius: 10, border: 'none',
              background: driveConfigured ? 'linear-gradient(135deg,#0ea5e9,#0284c7)' : '#cbd5e1',
              color: '#fff', fontWeight: 700, fontSize: 13, cursor: movingAll || !driveConfigured ? 'not-allowed' : 'pointer',
            }}
          >
            {movingAll ? '⏳ Moving…' : `Move all (${items.length})`}
          </button>
        )}
      </div>

      <div style={{ marginTop: 10, padding: '10px 14px', borderRadius: 10, background: '#f0f9ff', border: '1px solid #bae6fd', fontSize: 12, color: '#0369a1' }}>
        💡 Files keep the same link — downloads never break. If a file can't be moved, share your <b>old</b> Drive folder with <code>campusdeskaktu-uploder@steel-lacing-516909-k1.iam.gserviceaccount.com</code> (Editor) first.
      </div>

      {!driveConfigured && items.length > 0 && (
        <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e' }}>
          Google Drive is not configured — fix the connection above before moving files.
        </div>
      )}

      {items.length > 0 && (
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map(item => (
            <div key={item.id} style={{ padding: '10px 14px', border: '1px solid #f1f5f9', borderRadius: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>
                    📍 {item.locationError ? <span style={{ color: '#dc2626' }}>{item.locationError}</span> : (item.location || '…')}
                  </div>
                  <div style={{ fontSize: 12, color: '#0ea5e9' }}>→ {item.target}</div>
                </div>
                {errors[item.id] && <div style={{ fontSize: 12, color: '#dc2626', flexBasis: '100%' }}>{errors[item.id]}</div>}
                <button
                  onClick={() => moveOne(item.id)}
                  disabled={!!moving || movingAll || !driveConfigured}
                  style={{
                    padding: '7px 14px', borderRadius: 8, border: 'none', fontWeight: 700, fontSize: 12,
                    background: '#eff6ff', color: '#0284c7', cursor: moving || movingAll ? 'wait' : 'pointer', flexShrink: 0,
                  }}
                >
                  {moving === item.id ? '⏳ Moving…' : '→ Move'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
