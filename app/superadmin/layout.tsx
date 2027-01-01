export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import MobileSidebar from '@/components/MobileSidebar'

const navItems = [
  { href: '/superadmin',                    label: '🏠 Dashboard' },
  { href: '/superadmin/admins',             label: '👥 Admins' },
  { href: '/superadmin/approvals',          label: '✅ Approvals' },
  { href: '/superadmin/content-requests',   label: '📨 Requests' },
  { href: '/superadmin/email',              label: '✉️ Email' },
  { href: '/superadmin/students',           label: '🎓 Students' },
  { href: '/superadmin/email-log',          label: '📧 Email Log' },
  { href: '/superadmin/messages',           label: '📬 Messages' },
  { href: '/superadmin/resources',          label: '📚 Resources' },
  { href: '/superadmin/notices',            label: '📢 Notices' },
  { href: '/superadmin/content-status',     label: '📊 Content Status' },
  { href: '/superadmin/academic-structure', label: '📥 Import Structure' },
  { href: '/superadmin/analytics',          label: '📊 Analytics' },
  { href: '/superadmin/ads',                label: '📢 Ads' },
  { href: '/superadmin/activity',           label: '📋 Activity' },
  { href: '/superadmin/login-history',      label: '🔐 Login History' },
  { href: '/superadmin/universities',       label: '🏫 Universities' },
  { href: '/superadmin/courses',            label: '📚 Courses' },
  { href: '/superadmin/subjects',           label: '📖 Subjects' },
  { href: '/superadmin/cms',                label: '📝 CMS' },
  { href: '/superadmin/chatbot',            label: '🤖 Chatbot' },
  { href: '/superadmin/storage',            label: '☁️ Storage' },
]

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  let profile: any = null
  try { profile = await getUserProfile() } catch {}
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <MobileSidebar
        navItems={navItems}
        title="👑 Super Admin"
        color="linear-gradient(180deg,#4c1d95 0%,#5b21b6 100%)"
        email={profile.email}
      />
      <main style={{ flex: 1, background: '#f8fafc', overflowY: 'auto', minWidth: 0, paddingTop: 0 }}>
        {children}
      </main>
    </div>
  )
}
