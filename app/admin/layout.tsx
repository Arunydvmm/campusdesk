export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'
import { redirect } from 'next/navigation'
import MobileSidebar from '@/components/MobileSidebar'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let profile: any = null
  try { profile = await getUserProfile() } catch {}
  if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) redirect('/admin-login')
  if (!profile.is_active) redirect('/admin-login')

  let permissions: string[] = []
  try { permissions = await getAdminPermissions(profile.id) } catch {}

  const navItems = [
    { href: '/admin',                   label: '🏠 Dashboard' },
    { href: '/admin/resources',         label: '📚 My Resources' },
    { href: '/admin/submissions',       label: '📋 My Submissions' },
    { href: '/admin/content-status',    label: '📊 Content Status' },
    { href: '/admin/queries',           label: '💬 Queries' },
    { href: '/admin/content-requests',  label: '📨 Requests' },
    { href: '/admin/notices',           label: '📢 Notices' },
    ...(permissions.includes('upload_resources') || profile.role === 'super_admin'
      ? [{ href: '/admin/resources/upload', label: '⬆️ Upload' }]
      : []),
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <MobileSidebar
        navItems={navItems}
        title="🛡️ Admin Panel"
        color="linear-gradient(180deg,#1e3a8a 0%,#2563eb 100%)"
        email={profile.email}
      />
      <main style={{ flex: 1, background: '#f8fafc', overflowY: 'auto', minWidth: 0 }}>
        {children}
      </main>
    </div>
  )
}
