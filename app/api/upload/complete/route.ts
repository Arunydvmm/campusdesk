import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions, logActivity } from '@/lib/permissions'
import { isB2Configured, headB2Object, extractB2Key } from '@/lib/services/b2'
import { scheduleManifestSync } from '@/lib/manifest-sync'

/**
 * Step 2 of direct-to-B2 upload: called after the browser PUT succeeds.
 * Verifies the object exists in the bucket, then registers the resource
 * and creates the approval request — same as /api/upload does.
 */
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    let adminPerms: string[] = []
    if (profile.role !== 'super_admin') {
      adminPerms = await getAdminPermissions(profile.id)
      if (!adminPerms.includes('upload_resources')) {
        return NextResponse.json({ error: 'You need the upload_resources permission' }, { status: 403 })
      }
    }
    const directPublish = profile.role === 'super_admin' || adminPerms.includes('direct_publish')
    if (!isB2Configured()) {
      return NextResponse.json({ error: 'Backblaze B2 is not configured' }, { status: 400 })
    }

    const body = await request.json()
    const title          = (body.title || '').trim()
    const description    = (body.description || '').trim()
    const resourceTypeId = body.resourceTypeId || ''
    const universityId   = body.universityId || null
    const courseId       = body.courseId || null
    const semesterId     = body.semesterId || null
    const subjectId      = body.subjectId || null
    const year           = body.year || null
    const fileUrl        = body.fileUrl || ''
    const fileSize       = Number(body.fileSize) || 0
    const tags           = Array.isArray(body.tags) ? body.tags : String(body.tags || '').split(',').map((t: string) => t.trim()).filter(Boolean)

    if (!title)          return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!resourceTypeId) return NextResponse.json({ error: 'Resource type is required' }, { status: 400 })
    if (!fileUrl)        return NextResponse.json({ error: 'fileUrl is required' }, { status: 400 })

    // Verify the object actually landed in B2
    const key = extractB2Key(fileUrl)
    if (!key || !(await headB2Object(key))) {
      return NextResponse.json({ error: 'Uploaded file not found in storage — please retry the upload' }, { status: 400 })
    }

    const service = createServiceClient()

    const { data: resource, error: dbErr } = await service
      .from('resources')
      .insert({
        title,
        description:      description || null,
        university_id:    universityId,
        course_id:        courseId,
        semester_id:      semesterId,
        subject_id:       subjectId,
        resource_type_id: resourceTypeId,
        year:             year || null,
        tags:             tags.length > 0 ? tags : null,
        file_url:         fileUrl,
        storage_backend:  'b2',
        file_size:        fileSize || null,
        status:           directPublish ? 'approved' : 'pending',
        uploaded_by:      profile.id,
        is_published:     directPublish,
        published_at:     directPublish ? new Date().toISOString() : null,
        published_by:     directPublish ? profile.id : null,
        view_count:       0,
        download_count:   0,
      } as any)
      .select()
      .single() as any

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })

    await service.from('approvals').insert({
      entity_type:    'resource',
      entity_id:      resource.id,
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
      action: `Uploaded resource: ${title} (Backblaze B2 direct)`,
      category: 'resource', resourceId: resource.id, resourceType: 'resource',
    })

    scheduleManifestSync()
    return NextResponse.json({ success: true, resourceId: resource.id, fileUrl, storage: 'b2', message: `✅ File uploaded to Backblaze B2${directPublish ? ' and published' : ' and submitted for approval'}` })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Upload failed' }, { status: 500 })
  }
}
