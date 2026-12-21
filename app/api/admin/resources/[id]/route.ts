import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions, logActivity } from '@/lib/permissions'
import { scheduleManifestSync } from '@/lib/manifest-sync'

// PATCH — update own pending/rejected resource
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const service = createServiceClient()

    const adminPerms = profile.role === 'super_admin' ? ['direct_publish'] : await getAdminPermissions(profile.id)
    const directPublish = adminPerms.includes('direct_publish')

    // Verify ownership and status
    const { data: resource } = await service
      .from('resources')
      .select('id, status, is_published, uploaded_by, file_url')
      .eq('id', id)
      .single() as any

    if (!resource) return NextResponse.json({ error: 'Resource not found' }, { status: 404 })

    // Admins can only edit their own resources
    if (profile.role !== 'super_admin' && resource.uploaded_by !== profile.id) {
      return NextResponse.json({ error: 'You can only edit your own resources' }, { status: 403 })
    }

    // Admins and super admins can edit resources at any time, including after publish.
    // Edits to already-published resources apply in place (stay live, no re-approval).
    const wasPublished = resource.status === 'approved' || resource.status === 'published' || resource.is_published === true

    const body = await request.json()
    const { title, description, year, tags, resource_type_id, subject_id, semester_id, course_id, university_id } = body

    const { data: updated, error } = await service
      .from('resources')
      .update({
        title:           title || undefined,
        description:     description || null,
        year:            year || null,
        tags:            tags || null,
        resource_type_id: resource_type_id || undefined,
        subject_id:      subject_id || null,
        semester_id:     semester_id || null,
        course_id:       course_id || null,
        university_id:   university_id || null,
        // Already-live resources stay live — edits apply immediately without re-approval
        ...(wasPublished ? {} : {
          status:          directPublish ? 'approved' : 'pending',
          is_published:    directPublish,
          published_at:    directPublish ? new Date().toISOString() : null,
          published_by:    directPublish ? profile.id : null,
        }),
        updated_at:      new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Create new approval request — skipped for already-published resources (edits apply directly)
    if (!wasPublished) await service.from('approvals').insert({
      entity_type:    'resource',
      entity_id:      id,
      requested_by:   profile.id,
      status:         directPublish ? 'approved' : 'pending',
      reviewed_by:    directPublish ? profile.id : null,
      reviewed_at:    directPublish ? new Date().toISOString() : null,
      action:         directPublish ? 'approve' : null,
      reviewer_notes: directPublish ? 'Auto-approved: uploader has direct publish permission' : null,
      requested_at:   new Date().toISOString(),
    } as any)

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Edited resource: ${updated?.title || id}`,
      category: 'resource', resourceId: id, resourceType: 'resource',
    })

    scheduleManifestSync()
    return NextResponse.json({ success: true, resource: updated })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// DELETE — delete own pending/rejected resource
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const service = createServiceClient()

    // Verify ownership
    const { data: resource } = await service
      .from('resources')
      .select('id, title, status, uploaded_by, file_url')
      .eq('id', id)
      .single() as any

    if (!resource) return NextResponse.json({ error: 'Resource not found' }, { status: 404 })

    if (profile.role !== 'super_admin' && resource.uploaded_by !== profile.id) {
      return NextResponse.json({ error: 'You can only delete your own resources' }, { status: 403 })
    }

    if (profile.role !== 'super_admin' && resource.status === 'approved') {
      return NextResponse.json({ error: 'Approved resources cannot be deleted. Contact Super Admin.' }, { status: 403 })
    }

    // Delete from storage — Supabase bucket, Google Drive, or Cloudflare R2
    if (resource.file_url && resource.file_url.includes('/storage/v1/object/public/resources/')) {
      try {
        const path = resource.file_url.split('/storage/v1/object/public/resources/')[1]
        if (path) await service.storage.from('resources').remove([decodeURIComponent(path)])
      } catch {}
    } else {
      try {
        const { extractR2Key, deleteFromR2 } = await import('@/lib/services/r2')
        const r2Key = extractR2Key(resource.file_url)
        if (r2Key) {
          await deleteFromR2(r2Key)
        } else {
          const { extractB2Key, deleteFromB2 } = await import('@/lib/services/b2')
          const b2Key = extractB2Key(resource.file_url)
          if (b2Key) {
            await deleteFromB2(b2Key)
          } else {
            const { extractDriveFileId, deleteFile } = await import('@/lib/services/google-drive')
            const driveId = extractDriveFileId(resource.file_url)
            if (driveId) await deleteFile(driveId)
          }
        }
      } catch {}
    }

    // Delete related records
    await service.from('approvals').delete().eq('entity_id', id) as any
    await service.from('bookmarks').delete().eq('resource_id', id) as any
    await service.from('downloads').delete().eq('resource_id', id) as any

    // Delete the resource
    const { error } = await service.from('resources').delete().eq('id', id) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Deleted resource: ${resource.title || id}`,
      category: 'resource', resourceId: id, resourceType: 'resource',
    })

    scheduleManifestSync()
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
