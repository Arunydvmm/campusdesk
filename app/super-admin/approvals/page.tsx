import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {

// Force dynamic rendering
export const dynamic = 'force-dynamic'

  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '@/lib/utils'
import Link from 'next/link'
import { CheckSquare, Eye } from 'lucide-react'

export default async function ApprovalsPage() {
  const supabase = await createClient()

  // Fetch pending approval requests
  const { data: pendingApprovals } = await supabase
    .from('approval_requests')
    .select(`
      *,
      resources!approval_requests_entity_id_fkey (
        id,
        title,
        resource_types (name),
        subjects (name, code),
        courses (name)
      ),
      profiles!approval_requests_requested_by_fkey (
        full_name,
        email
      )
    `)
    .eq('entity_type', 'resource')
    .eq('status', 'pending')
    .order('requested_at', { ascending: false })

  // Fetch recent review history
  const { data: recentReviews } = await supabase
    .from('approval_requests')
    .select(`
      *,
      resources!approval_requests_entity_id_fkey (
        id,
        title
      ),
      profiles!approval_requests_requested_by_fkey (
        full_name,
        email
      )
    `)
    .eq('entity_type', 'resource')
    .neq('status', 'pending')
    .order('reviewed_at', { ascending: false })
    .limit(10)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Approval Management</h2>
        <p className="text-gray-600">Review and approve resource submissions</p>
      </div>

      {/* Pending Approvals */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>
                {pendingApprovals?.length || 0} items waiting for review
              </CardDescription>
            </div>
            <CheckSquare className="h-8 w-8 text-yellow-600" />
          </div>
        </CardHeader>
        <CardContent>
          {pendingApprovals && pendingApprovals.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Resource</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Submitted By</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingApprovals.map((approval) => {
                  const resource = approval.resources as any
                  const submitter = approval.profiles as any
                  return (
                    <TableRow key={approval.id}>
                      <TableCell className="font-medium">
                        {resource?.title}
                      </TableCell>
                      <TableCell>
                        {resource?.subjects?.name}
                        <div className="text-xs text-gray-500">
                          {resource?.subjects?.code}
                        </div>
                      </TableCell>
                      <TableCell>{resource?.resource_types?.name}</TableCell>
                      <TableCell>
                        {submitter?.full_name || submitter?.email}
                        <div className="text-xs text-gray-500">
                          {submitter?.email}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(approval.requested_at)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Link href={`/super-admin/approvals/${approval.id}`}>
                            <Button size="sm">
                              <Eye className="mr-1 h-3 w-3" />
                              Review
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <CheckSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No pending approvals
              </h3>
              <p className="text-gray-600">All submissions have been reviewed</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Reviews */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Reviews</CardTitle>
          <CardDescription>
            Recently approved or rejected submissions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentReviews && recentReviews.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Resource</TableHead>
                  <TableHead>Submitted By</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentReviews.map((review) => {
                  const resource = review.resources as any
                  const submitter = review.profiles as any
                  return (
                    <TableRow key={review.id}>
                      <TableCell className="font-medium">
                        {resource?.title}
                      </TableCell>
                      <TableCell>
                        {submitter?.full_name || submitter?.email}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            review.action === 'approved'
                              ? 'success'
                              : review.action === 'rejected'
                              ? 'destructive'
                              : 'default'
                          }
                        >
                          {review.action}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {review.reviewed_at
                          ? formatDate(review.reviewed_at)
                          : '-'}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              No review history yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
