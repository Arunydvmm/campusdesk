import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  FileText,
  Clock,
  CheckCircle,
  XCircle,
  MessageSquare,
  Upload,
  TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const profile = await getUserProfile()
  const supabase = await createClient()

  if (!profile) {
    return null
  }

  // Fetch admin statistics
  const [
    { count: totalResources },
    { count: pendingResources },
    { count: approvedResources },
    { count: rejectedResources },
    { count: assignedQueries },
  ] = await Promise.all([
    supabase
      .from('resources')
      .select('*', { count: 'exact', head: true })
      .eq('created_by', profile.id),
    supabase
      .from('resources')
      .select('*', { count: 'exact', head: true })
      .eq('created_by', profile.id)
      .eq('status', 'pending'),
    supabase
      .from('resources')
      .select('*', { count: 'exact', head: true })
      .eq('created_by', profile.id)
      .eq('status', 'approved'),
    supabase
      .from('resources')
      .select('*', { count: 'exact', head: true })
      .eq('created_by', profile.id)
      .eq('status', 'rejected'),
    supabase
      .from('student_queries')
      .select('*', { count: 'exact', head: true })
      .eq('assigned_to', profile.id)
      .neq('status', 'closed'),
  ])

  // Fetch recent resources
  const { data: recentResources } = await supabase
    .from('resources')
    .select(`
      *,
      resource_types (name),
      subjects (name, code)
    `)
    .eq('created_by', profile.id)
    .order('created_at', { ascending: false })
    .limit(5)

  const stats = [
    {
      name: 'Total Resources',
      value: totalResources || 0,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      name: 'Pending Approval',
      value: pendingResources || 0,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      name: 'Approved',
      value: approvedResources || 0,
      icon: CheckCircle,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      name: 'Rejected',
      value: rejectedResources || 0,
      icon: XCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
    },
    {
      name: 'Assigned Queries',
      value: assignedQueries || 0,
      icon: MessageSquare,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome back, {profile.full_name || 'Admin'}!
        </h2>
        <p className="text-gray-600">Here's an overview of your activity</p>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-4">
        <Link href="/admin/resources/upload">
          <Button>
            <Upload className="mr-2 h-4 w-4" />
            Upload Resource
          </Button>
        </Link>
        <Link href="/admin/queries">
          <Button variant="outline">
            <MessageSquare className="mr-2 h-4 w-4" />
            View Queries
          </Button>
        </Link>
      </div>

      {/* Statistics Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.name}>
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
        ))}
      </div>

      {/* Recent Resources */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Resources</CardTitle>
          <CardDescription>Your latest resource submissions</CardDescription>
        </CardHeader>
        <CardContent>
          {recentResources && recentResources.length > 0 ? (
            <div className="space-y-4">
              {recentResources.map((resource) => (
                <div
                  key={resource.id}
                  className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{resource.title}</div>
                    <div className="text-sm text-gray-500">
                      {(resource.subjects as any)?.name} ({(resource.subjects as any)?.code}) •{' '}
                      {(resource.resource_types as any)?.name}
                    </div>
                  </div>
                  <Badge
                    variant={
                      resource.status === 'approved'
                        ? 'success'
                        : resource.status === 'rejected'
                        ? 'destructive'
                        : resource.status === 'pending'
                        ? 'warning'
                        : 'default'
                    }
                  >
                    {resource.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p>No resources yet. Upload your first resource to get started!</p>
              <Link href="/admin/resources/upload">
                <Button className="mt-4">Upload Resource</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Overview</CardTitle>
          <CardDescription>Your contribution statistics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium">Approval Rate</span>
              </div>
              <div className="text-sm font-bold">
                {totalResources && totalResources > 0
                  ? Math.round(((approvedResources || 0) / totalResources) * 100)
                  : 0}
                %
              </div>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-green-600 transition-all"
                style={{
                  width: `${
                    totalResources && totalResources > 0
                      ? ((approvedResources || 0) / totalResources) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
