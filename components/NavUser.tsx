'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

// Navbar auth slot — client-side session check so ISR pages stay cached.
// Shows "👋 Hi, {first name}" linking to the role dashboard when logged in,
// otherwise the usual Sign In / Get Started links.
export default function NavUser() {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const supabase = createClient()
        const { data: { user: u } } = await supabase.auth.getUser()
        if (!alive) return
        if (u) {
          let name = (u.user_metadata?.full_name as string) || u.email?.split('@')[0] || 'there'
          let role = 'student'
          try {
            const { data: p } = await supabase
              .from('profiles')
              .select('full_name, role')
              .eq('id', u.id)
              .single() as any
            if (p?.full_name) name = p.full_name
            if (p?.role) role = p.role
          } catch {}
          if (alive) setUser({ name, role })
        }
      } catch {}
      if (alive) setLoaded(true)
    })()
    return () => { alive = false }
  }, [])

  // Placeholder keeps the nav from shifting while the session resolves
  if (!loaded) return <span style={{ display: 'inline-block', width: 110, height: 34 }} aria-hidden="true" />

  if (!user) {
    return (
      <>
        <Link href="/sign-in" className="cd-nav-link">Sign In</Link>
        <Link href="/sign-up" className="cd-btn-primary">Get Started</Link>
      </>
    )
  }

  const firstName = user.name.trim().split(/\s+/)[0] || 'there'
  const href = user.role === 'super_admin' ? '/superadmin' : user.role === 'admin' ? '/admin' : '/student'
  return (
    <Link href={href} className="cd-nav-link" style={{ fontWeight: 700, color: '#4f46e5' }}>
      👋 Hi, {firstName}
    </Link>
  )
}
