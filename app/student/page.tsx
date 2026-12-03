import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {

// Force dynamic rendering
export const dynamic = 'force-dynamic'

  Bookmark,
  Download,
  MessageSquare,
  FileText,
  TrendingUp,
} from 'lucide-react'
import Link from 'next/link'

export default async function StudentDashboard() {
  const profile = await getUserProfile()
  const supabase = await createClient()

  if (!profile) {
    return null
  }

  // Fetch student statistics
  const [
    { count: bookmarkCount },
    { count: downloadCount },
    { count: queryCount },
  ] = await Promise.all([
    supabase
      .from('bookmarks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', profile.id),
    supabase
      .from('download_logs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', profile.id),
    supabase
      .from('student_queries')
      .select('*', { count: 'exact', head: true })
      .eq('submitted_by', profile.id),
  ])

  // Fetch recent bookmarks
  const { data: recentBookmarks } = await supabase
    .from('bookmarks')
    .select(`
      *,
      resources (
        id,
        title,
        resource_types (name),
        subjects (name, code)
      )
    `)
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // Fetch recent downloads
  const { data: recentDownloads } = await supabase
    .from('download_logs')
    .select(`
      *,
      resources (
        id,
        title,
        resource_types (name),
        subjects (name, code)
      )
    `)
    .eq('user_id', profile.id)
    .order('downloaded_at', { ascending: false })
    .limit(5)

  const stats = [
    {
      name: 'Bookmarks',
      value: bookmarkCount || 0,
      icon: Bookmark,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      href: '/student/bookmarks',
    },
    {
      name: 'Downloads',
      value: downloadCount || 0,
      icon: Download,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      href: '/student/downloads',
    },
    {
      name: 'My Queries',
      value: queryCount || 0,
      icon: MessageSquare,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      href: '/student/queries',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">
          Welcome back, {profile.full_name || 'Student'}!
        </h2>
        <p className="text-gray-600">Your learning dashboard</p>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-4">
        <Link href="/">
          <Button>
            <FileText className="mr-2 h-4 w-4" />
            Browse Resources
          </Button>
        </Link>
        <Link href="/student/queries">
          <Button variant="outline">
            <MessageSquare className="mr-2 h-4 w-4" />
            Ask Question
          </Button>
        </Link>
      </div>

      {/* Statistics Grid */}
      <div className="grid gap-6 sm:grid-cols-3">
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

      {/* Recent Bookmarks */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Bookmarks</CardTitle>
              <CardDescription>Your saved resources for quick access</CardDescription>
            </div>
            <Link href="/student/bookmarks">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {recentBookmarks && recentBookmarks.length > 0 ? (
            <div className="space-y-4">
              {recentBookmarks.map((bookmark) => {
                const resource = bookmark.resources as any
                return (
                  <div
                    key={bookmark.id}
                    className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{resource?.title}</div>
                      <div className="text-sm text-gray-500">
                        {resource?.subjects?.name} ({resource?.subjects?.code}) •{' '}
                        {resource?.resource_types?.name}
                      </div>
                    </div>
                    <Link href={`/resources/${resource?.id}`}>
                      <Button size="sm">View</Button>
                    </Link>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <Bookmark className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p>No bookmarks yet. Start bookmarking resources to access them quickly!</p>
              <Link href="/">
                <Button className="mt-4">Browse Resources</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Downloads */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Recent Downloads</CardTitle>
              <CardDescription>Your download history</CardDescription>
            </div>
            <Link href="/student/downloads">
              <Button variant="outline" size="sm">
                View All
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {recentDownloads && recentDownloads.length > 0 ? (
            <div className="space-y-4">
              {recentDownloads.map((download) => {
                const resource = download.resources as any
                return (
                  <div
                    key={download.id}
                    className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{resource?.title}</div>
                      <div className="text-sm text-gray-500">
                        {resource?.subjects?.name} ({resource?.subjects?.code}) •{' '}
                        {resource?.resource_types?.name}
                      </div>
                    </div>
                    <Link href={`/resources/${resource?.id}`}>
                      <Button size="sm" variant="outline">View Again</Button>
                    </Link>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-8">
              <Download className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p>No downloads yet. Start downloading resources to build your collection!</p>
              <Link href="/">
                <Button className="mt-4">Browse Resources</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Study Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Study Activity</CardTitle>
          <CardDescription>Your learning progress</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium">Resources Accessed</span>
              </div>
              <div className="text-sm font-bold">{(bookmarkCount || 0) + (downloadCount || 0)}</div>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-green-600 transition-all"
                style={{
                  width: `${Math.min(((bookmarkCount || 0) + (downloadCount || 0)) / 50 * 100, 100)}%`,
                }}
              />
            </div>
            <div className="text-xs text-gray-500 text-center">
              Keep learning! Access more resources to level up.
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
