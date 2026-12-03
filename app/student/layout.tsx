import { redirect } from 'next/navigation'
import { getUserProfile } from '@/lib/auth/session'
import { StudentSidebar } from '@/components/student/student-sidebar'
import { StudentHeader } from '@/components/student/student-header'


// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getUserProfile()

  if (!profile) {
    redirect('/sign-in')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <StudentSidebar />

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <StudentHeader profile={profile} />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
