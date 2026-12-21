'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  CheckSquare,
  FileText,
  UserCog,
  Layout,
  BarChart3,
  GraduationCap,
  BookOpen,
  Megaphone,
} from 'lucide-react'

const navigation = [
  { name: 'Dashboard', href: '/superadmin', icon: LayoutDashboard },
  { name: 'Approvals', href: '/superadmin/approvals', icon: CheckSquare },
  { name: 'Resources', href: '/superadmin/resources', icon: FileText },
  { name: 'Notices', href: '/superadmin/notices', icon: Megaphone },
  { name: 'Academic Structure', href: '/superadmin/academic-structure', icon: BookOpen },
  { name: 'Admins', href: '/superadmin/admins', icon: UserCog },
  { name: 'Analytics', href: '/superadmin/analytics', icon: BarChart3 },
  { name: 'CMS', href: '/superadmin/cms', icon: Layout },
]

export function SuperAdminSidebar() {
  const pathname = usePathname()

  return (
    <div className="hidden w-64 flex-col border-r bg-gradient-to-b from-indigo-900 to-indigo-800 text-white lg:flex">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b border-indigo-700 px-6">
        <GraduationCap className="h-8 w-8 text-indigo-200" />
        <div>
          <div className="font-bold">CampusDeskAKTU</div>
          <div className="text-xs text-indigo-300">Super Admin</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-700 text-white'
                  : 'text-indigo-200 hover:bg-indigo-800 hover:text-white'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-indigo-700 p-4">
        <div className="text-xs text-indigo-300">
          Super Admin Portal v1.0
        </div>
      </div>
    </div>
  )
}
