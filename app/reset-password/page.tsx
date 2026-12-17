'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { resetPassword, updatePassword } from '@/app/actions/auth'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const [mode, setMode] = useState<'request' | 'confirm' | 'done' | 'error'>('request')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    async function handleRecovery() {
      const supabase = createClient()
      const code = searchParams.get('code')

      // PKCE flow: ?code=...
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) {
          setError('This reset link is invalid or has expired. Please request a new one.')
          setMode('error')
          return
        }
        setMode('confirm')
        return
      }

      // Implicit flow: tokens in URL hash (#access_token=...&refresh_token=...)
      const hash = window.location.hash
      if (hash && hash.includes('access_token')) {
        const params = new URLSearchParams(hash.replace(/^#/, ''))
        const access_token = params.get('access_token')
        const refresh_token = params.get('refresh_token')
        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({ access_token, refresh_token })
          if (error) {
            setError('This reset link is invalid or has expired. Please request a new one.')
            setMode('error')
            return
          }
          // Clean the hash from the URL
          window.history.replaceState(null, '', window.location.pathname)
          setMode('confirm')
          return
        }
      }

      // Supabase may also redirect with ?error=...&error_code=otp_expired
      const urlError = searchParams.get('error_description') || searchParams.get('error')
      if (urlError) {
        setError(decodeURIComponent(urlError.replace(/\+/g, ' ')))
        setMode('error')
      }
    }
    handleRecovery()
  }, [searchParams])

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(''); setMessage('')
    try {
      const result = await resetPassword(email)
      if (result?.error) {
        setError(result.error)
      } else {
        setMessage(result?.message || 'Password reset email sent. Please check your inbox.')
        setMode('done')
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (password.length < 6) { setError('Password must be at least 6 characters'); return }
    if (password !== confirm) { setError('Passwords do not match'); return }
    setLoading(true)
    try {
      const result = await updatePassword(password)
      if (result?.error) {
        setError(result.error)
      } else {
        setMode('done')
        setMessage('Your password has been updated. You can now sign in.')
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const inp: any = { width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#eff6ff,#eef2ff)', padding: 24, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 20, padding: 40, boxShadow: '0 8px 40px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎓</div>
            <div style={{ fontSize: 22, fontWeight: 800, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>CampusDeskAKTU</div>
          </Link>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '12px 0 4px' }}>
            {mode === 'confirm' ? 'Set a new password' : 'Reset your password'}
          </h1>
          <p style={{ fontSize: 14, color: '#64748b' }}>
            {mode === 'confirm' ? 'Choose a new password for your account' : "We'll email you a reset link"}
          </p>
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#dc2626', fontSize: 14, whiteSpace: 'pre-line' }}>⚠️ {error}</div>}
        {message && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#16a34a', fontSize: 14 }}>✅ {message}</div>}

        {mode === 'request' && (
          <form onSubmit={handleRequest} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lbl}>Email address</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" style={inp} disabled={loading} />
            </div>
            <button type="submit" disabled={loading} style={{ padding: '13px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>
        )}

        {mode === 'confirm' && (
          <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={lbl}>New password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 6 characters" minLength={6} style={inp} disabled={loading} />
            </div>
            <div>
              <label style={lbl}>Confirm new password</label>
              <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required placeholder="Repeat new password" minLength={6} style={inp} disabled={loading} />
            </div>
            <button type="submit" disabled={loading} style={{ padding: '13px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        )}

        {mode === 'done' && (
          <div style={{ textAlign: 'center' }}>
            <Link href="/sign-in" style={{ display: 'inline-block', padding: '13px 32px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, borderRadius: 10, textDecoration: 'none' }}>
              Go to Sign In
            </Link>
          </div>
        )}

        {mode === 'error' && (
          <div style={{ textAlign: 'center' }}>
            <button
              onClick={() => { setMode('request'); setError(''); setMessage('') }}
              style={{ padding: '13px 32px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer' }}
            >
              Request a new link
            </button>
          </div>
        )}

        {mode === 'request' && (
          <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13 }}>
            <Link href="/sign-in" style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>← Back to sign in</Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
        <div style={{ fontSize: 15, color: '#64748b' }}>Loading…</div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
