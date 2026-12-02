'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Bookmark,
  Download,
  MessageSquare,
  Bell,
  User,
  GraduationCap,
  Home,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/student', icon: LayoutDashboard },
  { name: 'Browse Resources', href: '/', icon: Home },
  { name: 'My Bookmarks', href: '/student/bookmarks', icon: Bookmark },
  { name: 'Download History', href: '/student/downloads', icon: Download },
  { name: 'My Queries', href: '/student/queries', icon: MessageSquare },
  { name: 'Notifications', href: '/student/notifications', icon: Bell },
  { name: 'Profile', href: '/student/profile', icon: User },
]

export function StudentSidebar() {
  const pathname = usePathname()

  return (
    <div className="hidden w-64 flex-col border-r bg-white lg:flex">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <GraduationCap className="h-8 w-8 text-blue-600" />
        <div>
          <div className="font-bold text-gray-900">CampusDesk</div>
          <div className="text-xs text-gray-500">Student Portal</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t p-4">
        <div className="text-xs text-gray-500">
          Student Portal v1.0
        </div>
      </div>
    </div>
  )
}
