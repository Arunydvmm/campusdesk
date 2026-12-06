'use client'

import { useEffect, useState } from 'react'

type VarDiag = {
  variable: string
  acceptedNames: string[]
  foundAs: string[]
  hasValue: boolean
  valueLength: number
  looksLikePlaceholder: boolean
  status: 'ok' | 'missing' | 'empty' | 'placeholder'
}

type SetupStatus = {
  configured: boolean
  authOk: boolean
  folderOk: boolean
  summary?: string
  vars?: VarDiag[]
  problems?: string[]
}

type TestResult = {
  ok: boolean
  authType?: string
  folderId?: string | null
  folderName?: string
  account?: string
  quota?: { usage?: string; limit?: string }
  missingVars?: string[]
  error?: string
}

function formatBytes(n?: string) {
  const num = Number(n)
  if (!n || isNaN(num)) return n || 'unknown'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0, v = num
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++ }
  return `${v.toFixed(1)} ${units[i]}`
}

const STATUS_STYLE: Record<VarDiag['status'], { icon: string; color: string; bg: string }> = {
  ok:          { icon: '✅', color: '#065f46', bg: '#ecfdf5' },
  missing:     { icon: '⚪', color: '#64748b', bg: '#f8fafc' },
  empty:       { icon: '🟠', color: '#9a3412', bg: '#fff7ed' },
  placeholder: { icon: '🟠', color: '#9a3412', bg: '#fff7ed' },
}

const REQUIRED = ['CLIENT_ID', 'CLIENT_SECRET', 'REFRESH_TOKEN', 'FOLDER_ID']

export default function DriveTestPanel() {
  const [status, setStatus] = useState<SetupStatus | null>(null)
  const [result, setResult] = useState<TestResult | null>(null)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    fetch('/api/drive-setup')
      .then(r => r.json())
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [])

  async function testConnection() {
    setTesting(true)
    setResult(null)
    try {
      const res = await fetch('/api/drive-setup', { method: 'POST' })
      setResult(await res.json())
    } catch (e: any) {
      setResult({ ok: false, error: e.message || 'Request failed' })
    } finally {
      setTesting(false)
    }
  }

  const configured = status?.configured ?? false
  const varRows = (status?.vars || []).filter(v => REQUIRED.includes(v.variable) || v.status === 'ok')

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      {/* Config status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
          background: configured ? '#ecfdf5' : '#fef2f2',
        }}>
          {configured ? '🟢' : '🔴'}
        </div>
        <div>
          <div style={{ fontWeight: 800, color: '#0f172a', fontSize: 16 }}>
            {status === null ? 'Checking configuration…' : configured ? 'Google Drive is configured' : 'Google Drive is not configured'}
          </div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
            Auth credentials: {status ? (status.authOk ? 'present' : 'missing/incomplete') : '…'} · Drive folder ID: {status ? (status.folderOk ? 'present' : 'missing/invalid') : '…'}
          </div>
        </div>
      </div>

      {/* Plain-language diagnosis */}
      {status?.summary && !configured && (
        <div style={{ margin: '12px 0 4px', padding: '12px 16px', borderRadius: 10, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e' }}>
          {status.summary}
        </div>
      )}

      {/* Per-variable status */}
      {varRows.length > 0 && (
        <div style={{ margin: '16px 0', border: '1px solid #f1f5f9', borderRadius: 12, overflow: 'hidden' }}>
          {varRows.map((v, i) => {
            const s = STATUS_STYLE[v.status]
            return (
              <div key={v.variable} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: i < varRows.length - 1 ? '1px solid #f8fafc' : 'none', background: s.bg }}>
                <span style={{ fontSize: 15 }}>{s.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{v.variable}</div>
                  <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'ui-monospace,monospace' }}>
                    {v.foundAs.length > 0 ? `found as ${v.foundAs.join(' / ')}` : `expects ${v.acceptedNames.join(' or ')}`}
                    {v.hasValue && ` · ${v.valueLength} chars`}
                  </div>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: s.color }}>
                  {v.status === 'ok' ? 'OK' : v.status === 'missing' ? 'MISSING' : v.status === 'empty' ? 'EMPTY' : 'PLACEHOLDER'}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Test button */}
      <button
        onClick={testConnection}
        disabled={testing || !configured}
        style={{
          padding: '12px 24px', borderRadius: 10, border: 'none', cursor: testing || !configured ? 'not-allowed' : 'pointer',
          background: configured ? 'linear-gradient(135deg,#7c3aed,#6d28d9)' : '#cbd5e1', color: '#fff', fontWeight: 700, fontSize: 14,
          opacity: testing ? 0.7 : 1,
        }}
      >
        {testing ? '⏳ Testing connection…' : '🔌 Test Connection'}
      </button>
      {!configured && <span style={{ fontSize: 12, color: '#94a3b8', marginLeft: 10 }}>Fix env vars first</span>}

      {/* Result */}
      {result && (
        <div style={{
          marginTop: 20, padding: 18, borderRadius: 12, fontSize: 14,
          background: result.ok ? '#ecfdf5' : '#fef2f2',
          border: `1px solid ${result.ok ? '#a7f3d0' : '#fecaca'}`,
        }}>
          {result.ok ? (
            <>
              <div style={{ fontWeight: 800, color: '#065f46', marginBottom: 6 }}>✅ Connected to Google Drive</div>
              {result.account && <div style={{ color: '#047857' }}>Account: {result.account}</div>}
              {result.folderName && <div style={{ color: '#047857' }}>Folder: {result.folderName} <span style={{ color: '#94a3b8' }}>({result.folderId})</span></div>}
              {result.quota && (
                <div style={{ color: '#047857' }}>
                  Drive storage used: {formatBytes(result.quota.usage)} / {formatBytes(result.quota.limit)}
                </div>
              )}
              <div style={{ color: '#047857', marginTop: 6 }}>New resource uploads will go to this Drive folder.</div>
            </>
          ) : (
            <>
              <div style={{ fontWeight: 800, color: '#991b1b', marginBottom: 6 }}>❌ Connection failed</div>
              {result.error && <div style={{ color: '#b91c1c' }}>{result.error}</div>}
              {result.missingVars && result.missingVars.length > 0 && (
                <div style={{ color: '#b91c1c', marginTop: 6 }}>
                  Missing env vars: {result.missingVars.join(', ')}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Raw endpoint for debugging */}
      <div style={{ marginTop: 20, fontSize: 12, color: '#94a3b8' }}>
        Raw diagnostic:{' '}
        <a href="/api/drive-setup" target="_blank" rel="noreferrer" style={{ color: '#3b82f6' }}>/api/drive-setup</a>
      </div>
    </div>
  )
}
