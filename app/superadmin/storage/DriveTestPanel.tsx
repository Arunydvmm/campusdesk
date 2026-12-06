'use client'

import { useEffect, useState } from 'react'

type SetupStatus = {
  configured: boolean
  vars: { auth: string; GOOGLE_DRIVE_FOLDER_ID: boolean }
}

type TestResult = {
  ok: boolean
  authType?: string
  folderId?: string | null
  folderName?: string
  account?: string
  missingVars?: string[]
  error?: string
}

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

  return (
    <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
      {/* Config status */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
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
            {status?.vars.auth && status.vars.auth !== 'none'
              ? `Auth: ${status.vars.auth === 'oauth' ? 'OAuth (refresh token)' : 'Service account'}`
              : 'No Drive credentials found in environment variables'}
            {status && ` · Folder ID: ${status.vars.GOOGLE_DRIVE_FOLDER_ID ? 'set' : 'missing'}`}
          </div>
        </div>
      </div>

      {/* Test button */}
      <button
        onClick={testConnection}
        disabled={testing}
        style={{
          padding: '12px 24px', borderRadius: 10, border: 'none', cursor: testing ? 'wait' : 'pointer',
          background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 14,
          opacity: testing ? 0.7 : 1,
        }}
      >
        {testing ? '⏳ Testing connection…' : '🔌 Test Connection'}
      </button>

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

      {/* Setup hint */}
      {!configured && (
        <div style={{ marginTop: 20, padding: 16, borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', fontSize: 13, color: '#92400e' }}>
          <strong>Setup needed:</strong> set <code>GOOGLE_DRIVE_CLIENT_ID</code>, <code>GOOGLE_DRIVE_CLIENT_SECRET</code>,{' '}
          <code>GOOGLE_DRIVE_REFRESH_TOKEN</code> and <code>GOOGLE_DRIVE_FOLDER_ID</code> in your environment, then restart the server.
        </div>
      )}
    </div>
  )
}
