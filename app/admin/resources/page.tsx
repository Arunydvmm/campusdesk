import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { Plus, FileText } from 'lucide-react'

// Force dynamic rendering for this page
export const dynamic = 'force-dynamic'

export default async function AdminResourcesPage() {
  const profile = await getUserProfile()
  const supabase = await createClient()

  if (!profile) {
    return null
  }

  // Fetch admin's resources
  const { data: resources } = await supabase
    .from('resources')
    .select(`
      *,
      resource_types (name),
      subjects (name, code),
      courses (name, code)
    `)
    .eq('created_by', profile.id)
    .order('created_at', { ascending: false })

  const statusColors: Record<string, any> = {
    draft: 'default',
    pending: 'warning',
    approved: 'success',
    rejected: 'destructive',
    archived: 'secondary',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Resources</h2>
          <p className="text-gray-600">Manage your uploaded resources</p>
        </div>
        <Link href="/admin/resources/upload">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Upload New Resource
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Resources</CardTitle>
          <CardDescription>
            {resources?.length || 0} total resources
          </CardDescription>
        </CardHeader>
        <CardContent>
          {resources && resources.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resources.map((resource) => (
                  <TableRow key={resource.id}>
                    <TableCell className="font-medium">{resource.title}</TableCell>
                    <TableCell>
                      {(resource.subjects as any)?.name}
                      <div className="text-xs text-gray-500">
                        {(resource.subjects as any)?.code}
                      </div>
                    </TableCell>
                    <TableCell>{(resource.resource_types as any)?.name}</TableCell>
                    <TableCell>
                      <Badge variant={statusColors[resource.status]}>
                        {resource.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(resource.created_at)}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm">
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No resources yet</h3>
              <p className="text-gray-600 mb-4">
                Upload your first resource to get started
              </p>
              <Link href="/admin/resources/upload">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Upload Resource
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
