export const dynamic = 'force-dynamic'

import Link from 'next/link'

// Layout does NOT redirect - pages handle their own auth
// This prevents redirect loops when Supabase env vars are missing
export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const navItems = [
    { href: '/superadmin',                    label: '🏠 Dashboard' },
    { href: '/superadmin/admins',             label: '👥 Admins' },
    { href: '/superadmin/approvals',          label: '✅ Approvals' },
    { href: '/superadmin/resources',          label: '📚 Resources' },
    { href: '/superadmin/academic-structure', label: '📥 Import Structure' },
    { href: '/superadmin/analytics',          label: '📊 Analytics' },
    { href: '/superadmin/activity',           label: '📋 Activity' },
    { href: '/superadmin/login-history',      label: '🔐 Login History' },
    { href: '/superadmin/universities',       label: '🏫 Universities' },
    { href: '/superadmin/courses',            label: '📚 Courses' },
    { href: '/superadmin/subjects',           label: '📖 Subjects' },
    { href: '/superadmin/cms',                label: '📝 CMS' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <aside style={{ width: 220, background: 'linear-gradient(180deg,#4c1d95 0%,#5b21b6 100%)', color: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }}>
        <div style={{ padding: '24px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', marginBottom: 6 }}>CAMPUSDESK</div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>👑 Super Admin</div>
        </div>
        <nav style={{ flex: 1, padding: '12px 10px' }}>
          {navItems.map(item => (
            <Link key={item.href} href={item.href} style={{ display: 'block', padding: '10px 12px', borderRadius: 8, color: 'rgba(255,255,255,0.85)', textDecoration: 'none', fontSize: 14, fontWeight: 500, marginBottom: 2 }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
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
