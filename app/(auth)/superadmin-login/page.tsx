'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SuperAdminLoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const supabase = createClient()

      // Step 1: sign in
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (authError) {
        fetch('/api/auth/log-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, success: false }) }).catch(() => {})
        setError('Invalid email or password.')
        setLoading(false)
        return
      }
      fetch('/api/auth/log-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, success: true }) }).catch(() => {})

      // Step 2: check role via server-side API (bypasses RLS issues)
      const res = await fetch('/api/auth/check-role')
      const data = await res.json()

      if (!data.role) {
        await supabase.auth.signOut()
        // Show the exact fix if profile is missing
        if (data.fix) {
          setError('Profile missing. Run this SQL in Supabase SQL Editor:\n' + data.fix)
        } else {
          setError('No profile found. User ID: ' + (data.userId || 'unknown') + '. Error: ' + (data.error || 'unknown'))
        }
        setLoading(false)
        return
      }

      if (data.role !== 'super_admin') {
        await supabase.auth.signOut()
        setError(`Access denied. Your role is "${data.role}".`)
        setLoading(false)
        return
      }

      if (!data.is_active) {
        await supabase.auth.signOut()
        setError('This account has been deactivated.')
        setLoading(false)
        return
      }

      // Step 3: redirect to dashboard
      router.push('/superadmin')
      router.refresh()
    } catch (err: any) {
      setError('Something went wrong: ' + (err?.message || 'unknown error'))
      setLoading(false)
    }
  }

  const inp: any = { width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#4c1d95,#7c3aed)', padding: 24, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 400, background: '#fff', borderRadius: 20, padding: 40, boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 60, height: 60, background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, margin: '0 auto 16px' }}>👑</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0 }}>Super Admin</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 6 }}>Restricted access</p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={lbl}>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="superadmin@campusdeskaktu.com" style={inp} />
          </div>
          <div>
            <label style={lbl}>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" style={inp} />
          </div>
          <button type="submit" disabled={loading} style={{ padding: '14px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 13 }}>
          <Link href="/" style={{ color: '#7c3aed', textDecoration: 'none' }}>← Back to Home</Link>
        </div>
      </div>
    </div>
  )
}
