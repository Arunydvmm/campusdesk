import { createClient } from '@/lib/supabase/server'
import { ApprovalReviewForm } from '@/components/super-admin/approval-review-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatFileSize } from '@/lib/utils'
import { redirect } from 'next/navigation'


// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function ApprovalDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()

  // Fetch approval request details
  const { data: approval, error } = await supabase
    .from('approval_requests')
    .select(`
      *,
      resources (
        *,
        resource_types (name),
        subjects (name, code),
        courses (name, code),
        branches (name),
        semesters (name),
        units (name, unit_number),
        academic_years (year)
      ),
      profiles:approval_requests_requested_by_fkey (
        full_name,
        email
      )
    `)
    .eq('id', params.id)
    .single()

  if (error || !approval) {
    redirect('/super-admin/approvals')
  }

  const resource = approval.resources as any
  const submitter = approval.profiles as any

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Review Submission</h2>
        <p className="text-gray-600">Review and approve or reject this resource</p>
      </div>

      {/* Resource Details */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{resource.title}</CardTitle>
              <CardDescription>
                Submitted by {submitter?.full_name || submitter?.email} on{' '}
                {formatDate(approval.requested_at)}
              </CardDescription>
            </div>
            <Badge variant="warning">Pending Review</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Basic Information */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-medium text-gray-500">Resource Type</div>
              <div className="text-base">{resource.resource_types?.name}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Academic Year</div>
              <div className="text-base">{resource.academic_years?.year || 'Not specified'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Course</div>
              <div className="text-base">
                {resource.courses?.name} ({resource.courses?.code})
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Branch</div>
              <div className="text-base">{resource.branches?.name || 'Not specified'}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Semester</div>
              <div className="text-base">{resource.semesters?.name}</div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-500">Subject</div>
              <div className="text-base">
                {resource.subjects?.name} ({resource.subjects?.code})
              </div>
            </div>
            {resource.units && (
              <div>
                <div className="text-sm font-medium text-gray-500">Unit</div>
                <div className="text-base">
                  Unit {resource.units.unit_number}: {resource.units.name}
                </div>
              </div>
            )}
            <div>
              <div className="text-sm font-medium text-gray-500">File Size</div>
              <div className="text-base">{formatFileSize(resource.file_size || 0)}</div>
            </div>
          </div>

          {/* Description */}
          {resource.description && (
            <div>
              <div className="text-sm font-medium text-gray-500 mb-1">Description</div>
              <p className="text-base text-gray-700">{resource.description}</p>
            </div>
          )}

          {/* Tags */}
          {resource.tags && resource.tags.length > 0 && (
            <div>
              <div className="text-sm font-medium text-gray-500 mb-2">Tags</div>
              <div className="flex flex-wrap gap-2">
                {resource.tags.map((tag: string, index: number) => (
                  <Badge key={index} variant="secondary">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Submitter Information */}
          <div className="border-t pt-4">
            <div className="text-sm font-medium text-gray-500 mb-2">Submitted By</div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-medium">
                {(submitter?.full_name || submitter?.email || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-medium">{submitter?.full_name || 'Unknown'}</div>
                <div className="text-xs text-gray-500">{submitter?.email}</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* File Preview */}
      <Card>
        <CardHeader>
          <CardTitle>File Preview</CardTitle>
          <CardDescription>Preview the uploaded PDF file</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border bg-gray-50 p-8 text-center">
            <div className="text-gray-500">
              PDF preview would appear here (requires PDF.js integration)
            </div>
            <div className="mt-4 text-sm text-gray-600">
              File: {resource.title}.pdf
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Review Form */}
      <ApprovalReviewForm approvalId={approval.id} resourceTitle={resource.title} />
    </div>
  )
}
