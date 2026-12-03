'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignUpPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [name, setName]         = useState('')
  const [error, setError]       = useState('')
  const [success, setSuccess]   = useState('')
  const [loading, setLoading]   = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(''); setSuccess('')
    try {
      const supabase = createClient()
      const { data, error: authError } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: name } }
      })
      if (authError) { setError(authError.message); setLoading(false); return }
      if (data.user) {
        // Create profile
        await supabase.from('profiles').upsert({
          id: data.user.id, email, full_name: name, role: 'student', is_active: true
        }) as any
        setSuccess('Account created! Please check your email to verify, then sign in.')
        setTimeout(() => router.push('/sign-in'), 3000)
      }
    } catch (err: any) {
      setError(err.message || 'Sign up failed')
    } finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '12px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10, fontSize: 15, outline: 'none', boxSizing: 'border-box' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#eff6ff,#eef2ff)', padding: 24, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <div style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 20, padding: 40, boxShadow: '0 8px 40px rgba(0,0,0,0.1)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🎓</div>
            <div style={{ fontSize: 22, fontWeight: 800, background: 'linear-gradient(135deg,#2563eb,#4f46e5)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>CampusDesk</div>
          </Link>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: '12px 0 4px' }}>Create your account</h1>
          <p style={{ fontSize: 14, color: '#64748b' }}>Already have an account? <Link href="/sign-in" style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link></p>
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#dc2626', fontSize: 14 }}>⚠️ {error}</div>}
        {success && <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px', marginBottom: 16, color: '#16a34a', fontSize: 14 }}>✅ {success}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label style={lbl}>Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} required placeholder="Your name" style={inp} disabled={loading} />
          </div>
          <div>
            <label style={lbl}>Email address</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" style={inp} disabled={loading} />
          </div>
          <div>
            <label style={lbl}>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 6 characters" minLength={6} style={inp} disabled={loading} />
          </div>
          <button type="submit" disabled={loading} style={{ padding: '13px', background: 'linear-gradient(135deg,#2563eb,#4f46e5)', color: '#fff', fontWeight: 700, fontSize: 16, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, marginTop: 4 }}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13 }}>
          <Link href="/" style={{ color: '#94a3b8', textDecoration: 'none' }}>← Back to home</Link>
        </div>
      </div>
    </div>
  )
}
