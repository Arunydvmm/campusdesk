'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function approveResource(approvalRequestId: string, notes?: string) {
  const supabase = await createClient()

  try {
    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Get the approval request
    const { data: approval, error: approvalError } = await supabase
      .from('approval_requests')
      .select('*, resources(*)')
      .eq('id', approvalRequestId)
      .single()

    if (approvalError || !approval) {
      return { error: 'Approval request not found' }
    }

    // Update the approval request
    const { error: updateApprovalError } = await supabase
      .from('approval_requests')
      .update({
        status: 'approved',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        action: 'approved',
        reviewer_notes: notes,
      })
      .eq('id', approvalRequestId)

    if (updateApprovalError) {
      return { error: 'Failed to update approval status' }
    }

    // Update the resource status
    const { error: updateResourceError } = await supabase
      .from('resources')
      .update({
        status: 'approved',
        is_published: true,
        published_at: new Date().toISOString(),
        published_by: user.id,
      })
      .eq('id', approval.entity_id)

    if (updateResourceError) {
      return { error: 'Failed to update resource status' }
    }

    // Create approval history entry
    await supabase.from('approval_history').insert({
      approval_request_id: approvalRequestId,
      action: 'approved',
      performed_by: user.id,
      notes,
    })

    // Create notification for the submitter
    await supabase.from('notifications').insert({
      user_id: approval.requested_by,
      type: 'approval_decision',
      title: 'Resource Approved',
      message: `Your resource "${(approval.resources as any)?.title}" has been approved and published.`,
      entity_type: 'resource',
      entity_id: approval.entity_id,
    })

    revalidatePath('/super-admin/approvals')
    revalidatePath('/admin')

    return { success: true }
  } catch (error: any) {
    console.error('Approval error:', error)
    return { error: error.message || 'Failed to approve resource' }
  }
}

export async function rejectResource(approvalRequestId: string, notes: string) {
  const supabase = await createClient()

  try {
    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Get the approval request
    const { data: approval, error: approvalError } = await supabase
      .from('approval_requests')
      .select('*, resources(*)')
      .eq('id', approvalRequestId)
      .single()

    if (approvalError || !approval) {
      return { error: 'Approval request not found' }
    }

    // Update the approval request
    const { error: updateApprovalError } = await supabase
      .from('approval_requests')
      .update({
        status: 'rejected',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        action: 'rejected',
        reviewer_notes: notes,
      })
      .eq('id', approvalRequestId)

    if (updateApprovalError) {
      return { error: 'Failed to update approval status' }
    }

    // Update the resource status
    const { error: updateResourceError } = await supabase
      .from('resources')
      .update({
        status: 'rejected',
        is_published: false,
      })
      .eq('id', approval.entity_id)

    if (updateResourceError) {
      return { error: 'Failed to update resource status' }
    }

    // Create approval history entry
    await supabase.from('approval_history').insert({
      approval_request_id: approvalRequestId,
      action: 'rejected',
      performed_by: user.id,
      notes,
    })

    // Create notification for the submitter
    await supabase.from('notifications').insert({
      user_id: approval.requested_by,
      type: 'approval_decision',
      title: 'Resource Rejected',
      message: `Your resource "${(approval.resources as any)?.title}" has been rejected. Reason: ${notes}`,
      entity_type: 'resource',
      entity_id: approval.entity_id,
    })

    revalidatePath('/super-admin/approvals')
    revalidatePath('/admin')

    return { success: true }
  } catch (error: any) {
    console.error('Rejection error:', error)
    return { error: error.message || 'Failed to reject resource' }
  }
}

export async function requestModification(approvalRequestId: string, notes: string) {
  const supabase = await createClient()

  try {
    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Get the approval request
    const { data: approval, error: approvalError } = await supabase
      .from('approval_requests')
      .select('*, resources(*)')
      .eq('id', approvalRequestId)
      .single()

    if (approvalError || !approval) {
      return { error: 'Approval request not found' }
    }

    // Update the approval request
    const { error: updateApprovalError } = await supabase
      .from('approval_requests')
      .update({
        status: 'pending',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        action: 'modification_requested',
        reviewer_notes: notes,
      })
      .eq('id', approvalRequestId)

    if (updateApprovalError) {
      return { error: 'Failed to update approval status' }
    }

    // Update the resource status
    const { error: updateResourceError } = await supabase
      .from('resources')
      .update({
        status: 'draft',
      })
      .eq('id', approval.entity_id)

    if (updateResourceError) {
      return { error: 'Failed to update resource status' }
    }

    // Create approval history entry
    await supabase.from('approval_history').insert({
      approval_request_id: approvalRequestId,
      action: 'modification_requested',
      performed_by: user.id,
      notes,
    })

    // Create notification for the submitter
    await supabase.from('notifications').insert({
      user_id: approval.requested_by,
      type: 'approval_decision',
      title: 'Modification Requested',
      message: `Your resource "${(approval.resources as any)?.title}" needs modifications. Feedback: ${notes}`,
      entity_type: 'resource',
      entity_id: approval.entity_id,
    })

    revalidatePath('/super-admin/approvals')
    revalidatePath('/admin')

    return { success: true }
  } catch (error: any) {
    console.error('Request modification error:', error)
    return { error: error.message || 'Failed to request modification' }
  }
}
