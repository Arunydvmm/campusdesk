'use client'

import { Button } from '@/components/ui/button'
import { Bell, LogOut, Menu } from 'lucide-react'
import { signOut } from '@/app/actions/auth'

interface SuperAdminHeaderProps {
  profile: {
    full_name: string | null
    email: string
  }
}

export function SuperAdminHeader({ profile }: SuperAdminHeaderProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" className="lg:hidden">
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-gray-900">Super Admin Dashboard</h1>
      </div>

      <div className="flex items-center gap-4">
        {/* Notifications */}
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1 top-1 flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500"></span>
          </span>
        </Button>

        {/* User Info */}
        <div className="hidden sm:block">
          <div className="text-sm font-medium text-gray-900">
            {profile.full_name || 'Super Admin'}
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
