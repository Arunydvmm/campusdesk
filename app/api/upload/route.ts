import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'
import { isDriveConfigured, uploadResourceFile, createAcademicFolderStructure } from '@/lib/services/google-drive'
import { isR2Configured, uploadResourceToR2 } from '@/lib/services/r2'
import { isB2Configured, uploadResourceToB2 } from '@/lib/services/b2'
import { logActivity } from '@/lib/permissions'
import { scheduleManifestSync } from '@/lib/manifest-sync'
import { sendNewSubmissionEmail } from '@/lib/email'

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
    // Super admins and admins with direct_publish skip the approval queue
    const directPublish = profile.role === 'super_admin' || adminPerms.includes('direct_publish')

    const formData = await request.formData()
    const file     = formData.get('file') as File | null
    const title    = (formData.get('title') as string || '').trim()
    const description    = (formData.get('description') as string || '').trim()
    const resourceTypeId = formData.get('resourceTypeId') as string || ''
    // All optional
    const universityId   = formData.get('universityId') as string || null
    const courseId       = formData.get('courseId') as string || null
    const semesterId     = formData.get('semesterId') as string || null
    const subjectId      = formData.get('subjectId') as string || null
    const year           = formData.get('year') as string || null
    const tagsRaw        = formData.get('tags') as string || ''
    const tags = tagsRaw.split(',').map((t: string) => t.trim()).filter(Boolean)
    const storageChoice  = (formData.get('storage') as string || '').toLowerCase()
    const useB2    = storageChoice === 'b2' || (!storageChoice && isB2Configured())
    const useR2    = !useB2 && (storageChoice === 'r2' || (!storageChoice && isR2Configured()))
    const useDrive = !useB2 && !useR2 && (storageChoice === 'drive' || (storageChoice !== 'supabase' && isDriveConfigured()))

    if (useDrive && !isDriveConfigured()) {
      return NextResponse.json({ error: 'Google Drive is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN and GOOGLE_DRIVE_FOLDER_ID (or service account vars).' }, { status: 400 })
    }
    if (useR2 && !isR2Configured()) {
      return NextResponse.json({ error: 'Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME and R2_PUBLIC_BASE_URL.' }, { status: 400 })
    }
    if (useB2 && !isB2Configured()) {
      return NextResponse.json({ error: 'Backblaze B2 is not configured. Set B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET_NAME, B2_ENDPOINT and B2_PUBLIC_BASE_URL.' }, { status: 400 })
    }

    if (!file)           return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!title)          return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!resourceTypeId) return NextResponse.json({ error: 'Resource type is required' }, { status: 400 })
    if (file.type !== 'application/pdf') return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
    if (file.size > 50 * 1024 * 1024)   return NextResponse.json({ error: 'File must be under 50MB' }, { status: 400 })
    // Vercel caps request bodies at ~4.5MB — ALL backends here proxy the
    // file through this function. Larger files must use the direct-to-B2
    // presigned upload flow (/api/upload/presign + /api/upload/complete).
    if (file.size > 4 * 1024 * 1024) {
      return NextResponse.json({ error: 'Files over ~4MB must use Backblaze B2 storage (direct upload)' }, { status: 400 })
    }

    const service = createServiceClient()
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)
    // Verify actual PDF content, not just the claimed MIME type
    if (buffer.slice(0, 5).toString('latin1') !== '%PDF-') {
      return NextResponse.json({ error: 'File content is not a valid PDF' }, { status: 400 })
    }

    const uploadToSupabase = async (): Promise<{ fileUrl: string; supabaseFilePath: string }> => {
      const safeName = title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)
      const filePath = `${profile.id}/${Date.now()}_${safeName}.pdf`

      const { error: storageError } = await service.storage
        .from('resources')
        .upload(filePath, buffer, { contentType: 'application/pdf', upsert: false })

      if (storageError) {
        if (storageError.message.includes('Bucket not found') || storageError.message.includes('bucket')) {
          throw new Error('Storage bucket not set up. Go to Supabase → Storage → Create bucket "resources" with Public ON')
        }
        throw new Error('File upload failed: ' + storageError.message)
      }

      const { data: urlData } = service.storage.from('resources').getPublicUrl(filePath)
      return { fileUrl: urlData.publicUrl, supabaseFilePath: filePath }
    }

    let fileUrl: string
    let driveFileId: string | null = null
    let r2Key: string | null = null
    let b2Key: string | null = null
    let supabaseFilePath: string | null = null
    let usedBackend: 'drive' | 'r2' | 'b2' | 'supabase' = 'supabase'

    if (useB2 || useR2 || useDrive) {
      // Resolve academic names once — used for Drive folders and R2 key prefixes
      let academic: { courseName: string; semesterName?: string; subjectName?: string; resourceTypeName?: string } = {
        courseName: 'General',
      }
      try {
        const [course, semester, subject, rtype] = await Promise.all([
          courseId   ? service.from('courses').select('name').eq('id', courseId).single()         : Promise.resolve({ data: null } as any),
          semesterId ? service.from('semesters').select('name').eq('id', semesterId).single()      : Promise.resolve({ data: null } as any),
          subjectId  ? service.from('subjects').select('name').eq('id', subjectId).single()        : Promise.resolve({ data: null } as any),
          service.from('resource_types').select('name').eq('id', resourceTypeId).single(),
        ]) as any[]
        academic = {
          courseName:       course?.data?.name || 'General',
          semesterName:     semester?.data?.name || undefined,
          subjectName:      subject?.data?.name || undefined,
          resourceTypeName: rtype?.data?.name || undefined,
        }
      } catch {}

      const safeName = `${Date.now()}_${title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`

      if (useB2) {
        try {
          const result = await uploadResourceToB2({ fileName: safeName, fileBuffer: buffer, ...academic })
          fileUrl = result.fileUrl
          b2Key = result.fileId
          usedBackend = 'b2'
        } catch (b2Err: any) {
          console.error('B2 upload failed, falling back to Supabase Storage:', b2Err?.message || b2Err)
          const up = await uploadToSupabase()
          fileUrl = up.fileUrl
          supabaseFilePath = up.supabaseFilePath
        }
      } else if (useR2) {
        try {
          const result = await uploadResourceToR2({ fileName: safeName, fileBuffer: buffer, ...academic })
          fileUrl = result.fileUrl
          r2Key = result.fileId
          usedBackend = 'r2'
        } catch (r2Err: any) {
          console.error('R2 upload failed, falling back to Supabase Storage:', r2Err?.message || r2Err)
          const up = await uploadToSupabase()
          fileUrl = up.fileUrl
          supabaseFilePath = up.supabaseFilePath
        }
      } else {
        try {
          // Upload to Google Drive — organized into academic folder structure when possible
          let driveFolderId: string | undefined
          try {
            driveFolderId = await createAcademicFolderStructure(academic)
          } catch (folderErr: any) {
            console.error('Drive folder structure failed, uploading to root folder:', folderErr?.message || folderErr)
          }

          const result = await uploadResourceFile({ fileName: safeName, fileBuffer: buffer, folderId: driveFolderId })
          fileUrl = result.fileUrl
          driveFileId = result.fileId
          usedBackend = 'drive'
        } catch (driveErr: any) {
          // Drive unavailable/failed — fall back to Supabase Storage
          console.error('Google Drive upload failed, falling back to Supabase Storage:', driveErr?.message || driveErr)
          const up = await uploadToSupabase()
          fileUrl = up.fileUrl
          supabaseFilePath = up.supabaseFilePath
        }
      }
    } else {
      // Upload to Supabase Storage
      const up = await uploadToSupabase()
      fileUrl = up.fileUrl
      supabaseFilePath = up.supabaseFilePath
    }

    // Save resource — all location fields are optional
    const { data: resource, error: dbErr } = await service
      .from('resources')
      .insert({
        title,
        description:      description || null,
        university_id:    universityId || null,
        course_id:        courseId || null,
        semester_id:      semesterId || null,
        subject_id:       subjectId || null,
        resource_type_id: resourceTypeId,
        year:             year || null,
        tags:             tags.length > 0 ? tags : null,
        file_url:         fileUrl,
        storage_backend:  usedBackend,
        file_size:        file.size,
        status:           directPublish ? 'approved' : 'pending',
        uploaded_by:      profile.id,
        is_published:     directPublish,
        published_at:     directPublish ? new Date().toISOString() : null,
        published_by:     directPublish ? profile.id : null,
        view_count:       0,
        download_count:   0,
      })
      .select()
      .single() as any

    if (dbErr) {
      if (supabaseFilePath) {
        await service.storage.from('resources').remove([supabaseFilePath]).catch(() => {})
      } else if (driveFileId) {
        const { deleteFile } = await import('@/lib/services/google-drive')
        await deleteFile(driveFileId).catch(() => {})
      } else if (r2Key) {
        const { deleteFromR2 } = await import('@/lib/services/r2')
        await deleteFromR2(r2Key).catch(() => {})
      } else if (b2Key) {
        const { deleteFromB2 } = await import('@/lib/services/b2')
        await deleteFromB2(b2Key).catch(() => {})
      }
      return NextResponse.json({ error: dbErr.message }, { status: 500 })
    }

    // Create approval record — auto-approved when the uploader can direct-publish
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
      action: `Uploaded resource: ${title} (${usedBackend === 'drive' ? 'Google Drive' : usedBackend === 'r2' ? 'Cloudflare R2' : usedBackend === 'b2' ? 'Backblaze B2' : 'Supabase'})`,
      category: 'resource', resourceId: resource.id, resourceType: 'resource',
    })

    // Pending review → email all active super admins (fallback: ADMIN_EMAIL)
    if (!directPublish) {
      try {
        const { data: supers } = await service
          .from('profiles')
          .select('email')
          .eq('role', 'super_admin')
          .eq('is_active', true) as any
        const emails = (supers || []).map((s: any) => s.email).filter(Boolean)
        const targets = emails.length > 0 ? emails : (process.env.ADMIN_EMAIL ? [process.env.ADMIN_EMAIL] : [])
        const uploaderName = profile.full_name || profile.email || 'Admin'
        for (const to of targets) {
          await sendNewSubmissionEmail(to, title, uploaderName, resource.id)
        }
      } catch {}
    }

    scheduleManifestSync()
    return NextResponse.json({
      success:    true,
      resourceId: resource.id,
      fileUrl,
      storage:    usedBackend,
      message:    `✅ File uploaded to ${usedBackend === 'drive' ? 'Google Drive' : usedBackend === 'r2' ? 'Cloudflare R2' : usedBackend === 'b2' ? 'Backblaze B2' : 'Supabase Storage'}${directPublish ? ' and published' : ' and submitted for approval'}`,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Upload failed' }, { status: 500 })
  }
}
