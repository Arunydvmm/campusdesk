export const dynamic = 'force-dynamic'

import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import MobileSidebar from '@/components/MobileSidebar'
import MobileBottomNav from '@/components/MobileBottomNav'

const navItems = [
  { href: '/student',               label: '🏠 Dashboard' },
  { href: '/courses',               label: '📚 Browse Courses' },
  { href: '/notes',                 label: '📝 Notes' },
  { href: '/pyqs',                  label: '❓ PYQs' },
  { href: '/syllabus',              label: '📋 Syllabus' },
  { href: '/student/queries',       label: '💬 My Queries' },
  { href: '/student/queries/new',   label: '+ New Query' },
]

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  let profile: any = null
  try { profile = await getUserProfile() } catch {}
  if (!profile) redirect('/sign-in')

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      <MobileSidebar
        navItems={navItems}
        title="👩‍🎓 Student Portal"
        color="linear-gradient(180deg,#059669,#10b981)"
        email={profile.full_name || profile.email}
      />
      <main style={{ flex: 1, background: '#f8fafc', overflowY: 'auto', minWidth: 0, paddingBottom: 72 }}>
        {children}
      </main>
      {/* Bottom nav only shown on mobile via CSS */}
      <MobileBottomNav />
    </div>
  )
}
