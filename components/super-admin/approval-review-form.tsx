'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CheckCircle, XCircle, Edit, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { approveResource, rejectResource, requestModification } from '@/app/actions/approvals'

interface ApprovalReviewFormProps {
  approvalId: string
  resourceTitle: string
}

export function ApprovalReviewForm({ approvalId, resourceTitle }: ApprovalReviewFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  async function handleApprove() {
    setIsLoading(true)
    setError(null)

    try {
      const result = await approveResource(approvalId, notes)
      
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success('Resource approved successfully!')
        router.push('/super-admin/approvals')
      }
    } catch (err: any) {
      setError('An unexpected error occurred')
      toast.error('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleReject() {
    if (!notes.trim()) {
      setError('Please provide a reason for rejection')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await rejectResource(approvalId, notes)
      
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success('Resource rejected')
        router.push('/super-admin/approvals')
      }
    } catch (err: any) {
      setError('An unexpected error occurred')
      toast.error('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  async function handleRequestModification() {
    if (!notes.trim()) {
      setError('Please provide modification instructions')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await requestModification(approvalId, notes)
      
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        toast.success('Modification requested')
        router.push('/super-admin/approvals')
      }
    } catch (err: any) {
      setError('An unexpected error occurred')
      toast.error('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Review Decision</CardTitle>
        <CardDescription>
          Approve, reject, or request modifications for this resource
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Notes / Feedback */}
        <div className="space-y-2">
          <Label htmlFor="notes">Review Notes / Feedback</Label>
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Enter your review notes or feedback for the submitter..."
            rows={5}
            disabled={isLoading}
          />
          <p className="text-xs text-gray-500">
            These notes will be shared with the submitter
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4">
          <Button
            onClick={handleApprove}
            disabled={isLoading}
            className="bg-green-600 hover:bg-green-700"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle className="mr-2 h-4 w-4" />
            )}
            Approve & Publish
          </Button>

          <Button
            onClick={handleRequestModification}
            disabled={isLoading || !notes.trim()}
            variant="outline"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Edit className="mr-2 h-4 w-4" />
            )}
            Request Modification
          </Button>

          <Button
            onClick={handleReject}
            disabled={isLoading || !notes.trim()}
            variant="destructive"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <XCircle className="mr-2 h-4 w-4" />
            )}
            Reject
          </Button>

          <Button
            variant="ghost"
            onClick={() => router.back()}
            disabled={isLoading}
          >
            Cancel
          </Button>
        </div>

        {/* Information */}
        <Alert>
          <AlertDescription>
            <strong>Approve:</strong> The resource will be published and visible to all users.<br />
            <strong>Request Modification:</strong> The resource will be sent back to the admin with your feedback.<br />
            <strong>Reject:</strong> The resource will be rejected and the admin will be notified with your reason.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}
