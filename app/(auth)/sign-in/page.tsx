'use client'

import { useState } from 'react'
import Link from 'next/link'
import { signIn } from '@/app/actions/auth'

export default function SignInPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const fd = new FormData(e.currentTarget)
    try {
      const result = await signIn({ email: fd.get('email') as string, password: fd.get('password') as string })
      if (result?.error) { setError(result.error); setLoading(false) }
      // On success the server action redirects — no client-side redirect needed
    } catch (err: any) {
      setError(err?.message || 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#eff6ff,#eef2ff)', padding: 24, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 20, padding: 40, boxShadow: '0 8px 40px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎓</div>
            <div style={{ fontSize: 22, fontWeight: 800, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              CampusDeskAKTU
            </div>
          </Link>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '12px 0 4px' }}>Sign in to your account</h1>
          <p style={{ fontSize: 14, color: '#64748b' }}>Or <Link href="/sign-up" style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>create a new account</Link></p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: '#dc2626', fontSize: 14 }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Email address</label>
            <input name="email" type="email" required placeholder="you@example.com"
              style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' as any }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Password</label>
            <input name="password" type="password" required placeholder="••••••••"
              style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' as any }} />
          </div>
          <button type="submit" disabled={loading}
            style={{ padding: '13px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <Link href="/" style={{ fontSize: 13, color: '#94a3b8', textDecoration: 'none' }}>← Back to home</Link>
        </div>

        <div style={{ marginTop: 24, padding: '16px', background: '#f8fafc', borderRadius: 10, fontSize: 12, color: '#64748b' }}>
          <div style={{ fontWeight: 700, marginBottom: 6, color: '#475569' }}>Quick access:</div>
          <div>Admin → <Link href="/admin-login" style={{ color: '#3b82f6', textDecoration: 'none' }}>/admin-login</Link></div>
          <div>Super Admin → <Link href="/superadmin-login" style={{ color: '#7c3aed', textDecoration: 'none' }}>/superadmin-login</Link></div>
        </div>
      </div>
    </div>
  )
}
