export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'
import Link from 'next/link'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let profile: any = null
  try {
    profile = await getUserProfile()
  } catch {}

  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
    redirect('/admin-login')
  }

  if (!profile.is_active) redirect('/admin-login')

  let permissions: string[] = []
  try { permissions = await getAdminPermissions(profile.id) } catch {}

  const navItems = [
    { href: '/admin',                   label: '🏠 Dashboard',     always: true },
    { href: '/admin/resources',         label: '📚 Resources',     perm: 'upload_resources' },
    { href: '/admin/resources/upload',  label: '⬆️ Upload',        perm: 'upload_resources' },
  ].filter(item => item.always || permissions.includes(item.perm!))

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {/* Sidebar */}
      <aside style={{ width: 210, background: 'linear-gradient(180deg,#1e3a8a 0%,#2563eb 100%)', color: '#fff', display: 'flex', flexDirection: 'column', flexShrink: 0, position: 'sticky', top: 0, height: '100vh', overflowY: 'auto' }}>
        <div style={{ padding: '24px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.5)', letterSpacing: '0.08em', marginBottom: 6 }}>CAMPUSDESK</div>
          <div style={{ fontSize: 15, fontWeight: 800, color: '#fff' }}>🛡️ Admin Panel</div>
        </div>
        <nav style={{ flex: 1, padding: '12px 10px' }}>
          {navItems.map(item => (
            <Link key={item.href} href={item.href} style={{ display: 'block', padding: '10px 12px', borderRadius: 8, color: 'rgba(255,255,255,0.85)', textDecoration: 'none', fontSize: 14, fontWeight: 500, marginBottom: 2 }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div style={{ padding: '12px 20px', background: 'rgba(0,0,0,0.15)', fontSize: 12 }}>
          <div style={{ color: 'rgba(255,255,255,0.5)', marginBottom: 2 }}>Permissions: {permissions.length}</div>
          <div style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11, wordBreak: 'break-all' as any }}>{profile.email}</div>
        </div>
      </aside>

      <main style={{ flex: 1, background: '#f8fafc', overflowY: 'auto', minWidth: 0 }}>
        {children}
      </main>
    </div>
  )
}
