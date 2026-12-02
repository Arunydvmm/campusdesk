'use client'

import { Button } from '@/components/ui/button'
import { Bell, LogOut, Menu } from 'lucide-react'
import { signOut } from '@/app/actions/auth'

interface StudentHeaderProps {
  profile: {
    full_name: string | null
    email: string
  }
}

export function StudentHeader({ profile }: StudentHeaderProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-gray-900">Student Dashboard</h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
        </Button>

        {/* User Info */}
        <div className="hidden sm:block">
          <div className="text-sm font-medium text-gray-900">
            {profile.full_name || 'Student'}
          </div>
          <div className="text-xs text-gray-500">{profile.email}</div>
        </div>

        {/* Sign Out */}
        <form action={signOut}>
          <Button variant="ghost" size="icon" type="submit">
            <LogOut className="h-5 w-5" />
          </Button>
        </form>
      </div>
    </header>
  )
}
