'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { scheduleManifestSync } from '@/lib/manifest-sync'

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
    const { data: approval, error: approvalError } = (await supabase
      .from('approvals')
      .select('*, resources(*)')
      .eq('id', approvalRequestId)
      .single()) as any

    if (approvalError || !approval) {
      return { error: 'Approval request not found' }
    }

    // Update the approval request
    const { error: updateApprovalError } = (await supabase
      .from('approvals')
      .update({
        status: 'approved',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        action: 'approve',
        reviewer_notes: notes,
      })
      .eq('id', approvalRequestId)) as any

    if (updateApprovalError) {
      return { error: 'Failed to update approval status' }
    }

    // Update the resource status
    const { error: updateResourceError } = (await supabase
      .from('resources')
      .update({
        status: 'approved',
        is_published: true,
        published_at: new Date().toISOString(),
        published_by: user.id,
      })
      .eq('id', (approval as any).entity_id)) as any

    if (updateResourceError) {
      return { error: 'Failed to update resource status' }
    }

    // Create notification for the submitter
    await supabase.from('notifications').insert({
      user_id: (approval as any).requested_by,
      type: 'approval',
      title: 'Resource Approved',
      message: `Your resource "${((approval as any).resources as any)?.title}" has been approved and published.`,
      link: `/resources/${(approval as any).entity_id}`,
    }) as any

    revalidatePath('/super-admin/approvals')
    revalidatePath('/admin')

    scheduleManifestSync()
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
    const { data: approval, error: approvalError } = (await supabase
      .from('approvals')
      .select('*, resources(*)')
      .eq('id', approvalRequestId)
      .single()) as any

    if (approvalError || !approval) {
      return { error: 'Approval request not found' }
    }

    // Update the approval request
    const { error: updateApprovalError } = (await supabase
      .from('approvals')
      .update({
        status: 'rejected',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        action: 'reject',
        reviewer_notes: notes,
      })
      .eq('id', approvalRequestId)) as any

    if (updateApprovalError) {
      return { error: 'Failed to update approval status' }
    }

    // Update the resource status
    const { error: updateResourceError } = (await supabase
      .from('resources')
      .update({
        status: 'rejected',
        is_published: false,
      })
      .eq('id', (approval as any).entity_id)) as any

    if (updateResourceError) {
      return { error: 'Failed to update resource status' }
    }

    // Create notification for the submitter
    await supabase.from('notifications').insert({
      user_id: (approval as any).requested_by,
      type: 'approval',
      title: 'Resource Rejected',
      message: `Your resource "${((approval as any).resources as any)?.title}" has been rejected. Reason: ${notes}`,
      link: `/admin/resources`,
    }) as any

    revalidatePath('/super-admin/approvals')
    revalidatePath('/admin')

    scheduleManifestSync()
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
    const { data: approval, error: approvalError } = (await supabase
      .from('approvals')
      .select('*, resources(*)')
      .eq('id', approvalRequestId)
      .single()) as any

    if (approvalError || !approval) {
      return { error: 'Approval request not found' }
    }

    // Update the approval request
    const { error: updateApprovalError } = (await supabase
      .from('approvals')
      .update({
        status: 'pending',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        action: 'request_changes',
        reviewer_notes: notes,
      })
      .eq('id', approvalRequestId)) as any

    if (updateApprovalError) {
      return { error: 'Failed to update approval status' }
    }

    // Update the resource status
    const { error: updateResourceError } = (await supabase
      .from('resources')
      .update({
        status: 'pending',
      })
      .eq('id', (approval as any).entity_id)) as any

    if (updateResourceError) {
      return { error: 'Failed to update resource status' }
    }

    // Create notification for the submitter
    await supabase.from('notifications').insert({
      user_id: (approval as any).requested_by,
      type: 'approval',
      title: 'Modification Requested',
      message: `Your resource "${((approval as any).resources as any)?.title}" needs modifications. Feedback: ${notes}`,
      link: `/admin/resources`,
    }) as any

    revalidatePath('/super-admin/approvals')
    revalidatePath('/admin')

    scheduleManifestSync()
    return { success: true }
  } catch (error: any) {
    console.error('Request modification error:', error)
    return { error: error.message || 'Failed to request modification' }
  }
}
