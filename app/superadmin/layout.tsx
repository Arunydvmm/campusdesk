import { redirect } from 'next/navigation'
import { getUserProfile } from '@/lib/auth/session'
import { SuperAdminSidebar } from '@/components/super-admin/super-admin-sidebar'
import { SuperAdminHeader } from '@/components/super-admin/super-admin-header'


// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getUserProfile()

  if (!profile || profile.role !== 'super_admin') {
    redirect('/sign-in')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <SuperAdminSidebar />

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <SuperAdminHeader profile={profile} />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
