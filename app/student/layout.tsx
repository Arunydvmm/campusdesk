export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { getUserProfile } from '@/lib/auth/session'
import Link from 'next/link'

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  let profile: any = null
  try { profile = await getUserProfile() } catch {}

  if (!profile) redirect('/sign-in')

  const navItems = [
    { href: '/student',                label: '🏠 Dashboard' },
    { href: '/notes',                  label: '📝 Notes' },
    { href: '/pyqs',                   label: '❓ PYQs' },
    { href: '/syllabus',               label: '📋 Syllabus' },
    { href: '/student/queries',        label: '💬 My Queries' },
    { href: '/student/queries/new',    label: '+ New Query' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <aside style={{ width: 210, background: 'linear-gradient(180deg,#059669,#10b981)', color: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'sticky', top: 0, height: '100vh' }}>
        <div style={{ padding: '24px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.15)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', marginBottom: 6 }}>CAMPUSDESK</div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>👩‍🎓 Student Portal</div>
        </div>
        <nav style={{ flex: 1, padding: '12px 10px' }}>
          {navItems.map(item => (
            <Link key={item.href} href={item.href} style={{ display: 'block', padding: '10px 12px', borderRadius: 8, color: 'rgba(255,255,255,0.85)', textDecoration: 'none', fontSize: 14, fontWeight: 500, marginBottom: 2 }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }}>
          <div style={{ color: 'rgba(255,255,255,0.6)', marginBottom: 6 }}>{profile.full_name || profile.email}</div>
          <form action="/api/auth/signout" method="POST">
            <button type="submit" style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: 600 }}>Sign Out →</button>
          </form>
        </div>
      </aside>
      <main style={{ flex: 1, background: '#f8fafc', overflowY: 'auto', minWidth: 0 }}>
        {children}
      </main>
    </div>
  )
}
