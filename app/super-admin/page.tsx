import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {

// Force dynamic rendering
export const dynamic = 'force-dynamic'

  FileText,
  Users,
  UserCog,
  MessageSquare,
  CheckSquare,
  TrendingUp,
  Download,
  Eye,
} from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default async function SuperAdminDashboard() {
  const profile = await getUserProfile()
  const supabase = await createClient()

  if (!profile) {
    return null
  }

  // Fetch platform statistics
  const [
    { count: totalResources },
    { count: pendingApprovals },
    { count: totalStudents },
    { count: totalAdmins },
    { count: totalQueries },
    { count: openQueries },
  ] = await Promise.all([
    supabase.from('resources').select('*', { count: 'exact', head: true }),
    supabase
      .from('resources')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending'),
    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student'),
    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'admin'),
    supabase.from('student_queries').select('*', { count: 'exact', head: true }),
    supabase
      .from('student_queries')
      .select('*', { count: 'exact', head: true })
      .in('status', ['open', 'assigned', 'in_progress']),
  ])

  // Fetch recent pending approvals
  const { data: pendingItems } = await supabase
    .from('resources')
    .select(`
      *,
      resource_types (name),
      subjects (name, code),
      profiles!resources_created_by_fkey (full_name, email)
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(5)

  // Fetch resource statistics
  const { data: resourceStats } = await supabase
    .from('resources')
    .select('download_count, view_count')

  const totalDownloads = resourceStats?.reduce((sum, r) => sum + (r.download_count || 0), 0) || 0
  const totalViews = resourceStats?.reduce((sum, r) => sum + (r.view_count || 0), 0) || 0

  const stats = [
    {
      name: 'Total Resources',
      value: totalResources || 0,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      href: '/super-admin/resources',
    },
    {
      name: 'Pending Approvals',
      value: pendingApprovals || 0,
      icon: CheckSquare,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      href: '/super-admin/approvals',
    },
    {
      name: 'Total Students',
      value: totalStudents || 0,
      icon: Users,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      href: '/super-admin/students',
    },
    {
      name: 'Active Admins',
      value: totalAdmins || 0,
      icon: UserCog,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      href: '/super-admin/admins',
    },
    {
      name: 'Open Queries',
      value: openQueries || 0,
      icon: MessageSquare,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      href: '/super-admin/queries',
    },
    {
      name: 'Total Downloads',
      value: totalDownloads,
      icon: Download,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      href: '/super-admin/analytics',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome, {profile.full_name || 'Super Admin'}!
        </h2>
        <p className="text-gray-600">Platform overview and management</p>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-4">
        <Link href="/super-admin/approvals">
          <Button>
            <CheckSquare className="mr-2 h-4 w-4" />
            Review Approvals ({pendingApprovals || 0})
          </Button>
        </Link>
        <Link href="/super-admin/queries">
          <Button variant="outline">
            <MessageSquare className="mr-2 h-4 w-4" />
            Manage Queries
          </Button>
        </Link>
        <Link href="/super-admin/analytics">
          <Button variant="outline">
            <TrendingUp className="mr-2 h-4 w-4" />
            View Analytics
          </Button>
        </Link>
      </div>

      {/* Statistics Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <Link href={stat.href} key={stat.name}>
            <Card className="transition-all hover:shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.name}</CardTitle>
                <div className={`rounded-lg p-2 ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Pending Approvals */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>Resources waiting for your review</CardDescription>
            </div>
            <Link href="/super-admin/approvals">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {pendingItems && pendingItems.length > 0 ? (
            <div className="space-y-4">
              {pendingItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{item.title}</div>
                    <div className="text-sm text-gray-500">
                      {(item.subjects as any)?.name} ({(item.subjects as any)?.code}) •{' '}
                      {(item.resource_types as any)?.name}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Submitted by {(item.profiles as any)?.full_name || (item.profiles as any)?.email}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="warning">Pending</Badge>
                    <Link href={`/super-admin/approvals/${item.id}`}>
                      <Button size="sm">Review</Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <CheckSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p>No pending approvals. All caught up!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Platform Overview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Platform Activity</CardTitle>
            <CardDescription>Recent platform metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium">Total Views</span>
              </div>
              <div className="text-sm font-bold">{totalViews.toLocaleString()}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium">Total Downloads</span>
              </div>
              <div className="text-sm font-bold">{totalDownloads.toLocaleString()}</div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-purple-600" />
                <span className="text-sm font-medium">Total Queries</span>
              </div>
              <div className="text-sm font-bold">{totalQueries || 0}</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>Platform status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Database</span>
              <Badge variant="success">Operational</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Google Drive</span>
              <Badge variant="success">Connected</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Authentication</span>
              <Badge variant="success">Active</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
