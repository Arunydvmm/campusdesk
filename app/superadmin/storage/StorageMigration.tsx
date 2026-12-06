'use client'

import { useEffect, useState } from 'react'

type Item = {
  id: string
  title: string
  file_url: string
  file_size?: number | null
  created_at: string
}

export default function StorageMigration() {
  const [items, setItems] = useState<Item[] | null>(null)
  const [driveConfigured, setDriveConfigured] = useState(false)
  const [migrating, setMigrating] = useState<string | null>(null)
  const [migrated, setMigrated] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [migratingAll, setMigratingAll] = useState(false)

  async function load() {
    try {
      const res = await fetch('/api/superadmin/migrate-storage')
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

  async function migrateOne(id: string) {
    setMigrating(id)
    setErrors(prev => { const n = { ...prev }; delete n[id]; return n })
    try {
      const res = await fetch('/api/superadmin/migrate-storage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resourceId: id }),
      })
      const json = await res.json()
      if (res.ok && json.success) {
        setMigrated(prev => new Set(prev).add(id))
        setItems(prev => prev?.filter(i => i.id !== id) ?? null)
      } else {
        setErrors(prev => ({ ...prev, [id]: json.error || 'Migration failed' }))
      }
    } catch (e: any) {
      setErrors(prev => ({ ...prev, [id]: e.message || 'Migration failed' }))
    } finally {
      setMigrating(null)
    }
  }

  async function migrateAll() {
    if (!items?.length) return
    setMigratingAll(true)
    for (const item of items) {
      if (migrated.has(item.id)) continue
      await migrateOne(item.id)
    }
    setMigratingAll(false)
  }

  if (items === null) {
    return (
      <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, marginTop: 24 }}>
        <div style={{ color: '#94a3b8', fontSize: 14 }}>Loading migration status…</div>
      </div>
    )
  }

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, marginTop: 24, boxShadow: '0 2px 8px rgba(0,0,0,0.05)', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 8 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', margin: 0 }}>🗄️ → ☁️ Migrate Supabase files to Drive</h2>
          <p style={{ color: '#64748b', fontSize: 13, marginTop: 4 }}>
            {items.length === 0
              ? 'All files are already on Google Drive 🎉'
              : `${items.length} resource${items.length === 1 ? '' : 's'} still stored in Supabase Storage`}
          </p>
        </div>
        {items.length > 0 && (
          <button
            onClick={migrateAll}
            disabled={migratingAll || !driveConfigured}
            style={{
              padding: '10px 20px', borderRadius: 10, border: 'none',
              background: driveConfigured ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#cbd5e1',
              color: '#fff', fontWeight: 700, fontSize: 13, cursor: migratingAll || !driveConfigured ? 'not-allowed' : 'pointer',
            }}
          >
            {migratingAll ? '⏳ Migrating…' : `Migrate all (${items.length})`}
          </button>
        )}
      </div>

      {!driveConfigured && items.length > 0 && (
        <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e' }}>
          Google Drive is not configured — fix the connection above before migrating.
        </div>
      )}

      {items.length > 0 && (
        <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map(item => (
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', border: '1px solid #f1f5f9', borderRadius: 10, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: '#0f172a', fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                <div style={{ fontSize: 12, color: '#94a3b8' }}>
                  🗄️ Supabase{item.file_size ? ` · ${(item.file_size / 1024 / 1024).toFixed(1)} MB` : ''}
                </div>
              </div>
              {errors[item.id] && <div style={{ fontSize: 12, color: '#dc2626' }}>{errors[item.id]}</div>}
              <button
                onClick={() => migrateOne(item.id)}
                disabled={!!migrating || migratingAll || !driveConfigured}
                style={{
                  padding: '7px 14px', borderRadius: 8, border: 'none', fontWeight: 700, fontSize: 12,
                  background: '#eff6ff', color: '#2563eb', cursor: migrating || migratingAll ? 'wait' : 'pointer',
                }}
              >
                {migrating === item.id ? '⏳ Moving…' : '→ Drive'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
