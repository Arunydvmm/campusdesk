import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions, logActivity } from '@/lib/permissions'
import { isDriveConfigured, uploadResourceFile, createAcademicFolderStructure } from '@/lib/services/google-drive'
import { isR2Configured, uploadResourceToR2 } from '@/lib/services/r2'
import { isB2Configured, uploadResourceToB2 } from '@/lib/services/b2'
import { scheduleManifestSync } from '@/lib/manifest-sync'

const CHUNK_PREFIX = '.chunks'

async function downloadChunks(service: any, uploadId: string, total: number): Promise<Buffer[]> {
  const chunks: Buffer[] = []
  for (let i = 0; i < total; i++) {
    const path = `${CHUNK_PREFIX}/${uploadId}/${String(i).padStart(5, '0')}`
    const { data, error } = await service.storage.from('resources').download(path) as any
    if (error || !data) throw new Error(`Missing chunk ${i + 1}/${total}`)
    chunks.push(Buffer.from(await data.arrayBuffer()))
  }
  return chunks
}

async function deleteChunks(service: any, uploadId: string, total: number) {
  const paths = Array.from({ length: total }, (_, i) => `${CHUNK_PREFIX}/${uploadId}/${String(i).padStart(5, '0')}`)
  await service.storage.from('resources').remove(paths).catch(() => {})
}

// POST /api/upload/chunked — step 2 of chunked upload.
// Reassembles staged chunks into the final file, pushes it to the chosen
// storage backend, and registers the resource + approval — same result as /api/upload.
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

    const body = await request.json()
    const uploadId       = String(body.uploadId || '')
    const totalChunks    = Number(body.totalChunks)
    const fileSize       = Number(body.fileSize) || 0
    const fileName       = String(body.fileName || 'document.pdf')
    const title          = String(body.title || '').trim()
    const description    = String(body.description || '').trim()
    const resourceTypeId = body.resourceTypeId || ''
    const universityId   = body.universityId || null
    const courseId       = body.courseId || null
    const semesterId     = body.semesterId || null
    const subjectId      = body.subjectId || null
    const year           = body.year || null
    const tags           = Array.isArray(body.tags) ? body.tags : String(body.tags || '').split(',').map((t: string) => t.trim()).filter(Boolean)
    const storageChoice  = String(body.storage || '').toLowerCase()

    if (!/^[a-zA-Z0-9-]{8,64}$/.test(uploadId)) {
      return NextResponse.json({ error: 'Invalid uploadId' }, { status: 400 })
    }
    if (!Number.isInteger(totalChunks) || totalChunks < 1 || totalChunks > 1000) {
      return NextResponse.json({ error: 'Invalid totalChunks' }, { status: 400 })
    }
    if (!title)          return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!resourceTypeId) return NextResponse.json({ error: 'Resource type is required' }, { status: 400 })
    if (fileSize <= 0 || fileSize > 50 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be between 1 byte and 50MB' }, { status: 400 })
    }

    const service = createServiceClient()

    // Reassemble chunks
    const chunks = await downloadChunks(service, uploadId, totalChunks)
    const buffer = Buffer.concat(chunks)
    await deleteChunks(service, uploadId, totalChunks)

    if (buffer.length !== fileSize) {
      return NextResponse.json({ error: `File incomplete — expected ${fileSize} bytes, got ${buffer.length}` }, { status: 400 })
    }
    if (buffer.slice(0, 5).toString('latin1') !== '%PDF-') {
      return NextResponse.json({ error: 'File content is not a valid PDF' }, { status: 400 })
    }

    const useB2    = storageChoice === 'b2' || (!storageChoice && isB2Configured())
    const useR2    = !useB2 && (storageChoice === 'r2' || (!storageChoice && isR2Configured()))
    const useDrive = !useB2 && !useR2 && (storageChoice === 'drive' || (storageChoice !== 'supabase' && isDriveConfigured()))

    if (useDrive && !isDriveConfigured()) {
      return NextResponse.json({ error: 'Google Drive is not configured.' }, { status: 400 })
    }
    if (useR2 && !isR2Configured()) {
      return NextResponse.json({ error: 'Cloudflare R2 is not configured.' }, { status: 400 })
    }
    if (useB2 && !isB2Configured()) {
      return NextResponse.json({ error: 'Backblaze B2 is not configured.' }, { status: 400 })
    }

    const uploadToSupabase = async (): Promise<{ fileUrl: string; supabaseFilePath: string }> => {
      const safeName = title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)
      const filePath = `${profile.id}/${Date.now()}_${safeName}.pdf`
      const { error: storageError } = await service.storage
        .from('resources')
        .upload(filePath, buffer, { contentType: 'application/pdf', upsert: false }) as any
      if (storageError) throw new Error('File upload failed: ' + storageError.message)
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
      let academic: { courseName: string; semesterName?: string; subjectName?: string; resourceTypeName?: string } = { courseName: 'General' }
      try {
        const [course, semester, subject, rtype] = await Promise.all([
          courseId   ? service.from('courses').select('name').eq('id', courseId).single()    : Promise.resolve({ data: null } as any),
          semesterId ? service.from('semesters').select('name').eq('id', semesterId).single() : Promise.resolve({ data: null } as any),
          subjectId  ? service.from('subjects').select('name').eq('id', subjectId).single()   : Promise.resolve({ data: null } as any),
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
          fileUrl = result.fileUrl; b2Key = result.fileId; usedBackend = 'b2'
        } catch (b2Err: any) {
          console.error('B2 upload failed, falling back to Supabase Storage:', b2Err?.message || b2Err)
          const up = await uploadToSupabase(); fileUrl = up.fileUrl; supabaseFilePath = up.supabaseFilePath
        }
      } else if (useR2) {
        try {
          const result = await uploadResourceToR2({ fileName: safeName, fileBuffer: buffer, ...academic })
          fileUrl = result.fileUrl; r2Key = result.fileId; usedBackend = 'r2'
        } catch (r2Err: any) {
          console.error('R2 upload failed, falling back to Supabase Storage:', r2Err?.message || r2Err)
          const up = await uploadToSupabase(); fileUrl = up.fileUrl; supabaseFilePath = up.supabaseFilePath
        }
      } else {
        try {
          let driveFolderId: string | undefined
          try {
            driveFolderId = await createAcademicFolderStructure(academic)
          } catch (folderErr: any) {
            console.error('Drive folder structure failed, uploading to root folder:', folderErr?.message || folderErr)
          }
          const result = await uploadResourceFile({ fileName: safeName, fileBuffer: buffer, folderId: driveFolderId })
          fileUrl = result.fileUrl; driveFileId = result.fileId; usedBackend = 'drive'
        } catch (driveErr: any) {
          console.error('Google Drive upload failed, falling back to Supabase Storage:', driveErr?.message || driveErr)
          const up = await uploadToSupabase(); fileUrl = up.fileUrl; supabaseFilePath = up.supabaseFilePath
        }
      }
    } else {
      const up = await uploadToSupabase()
      fileUrl = up.fileUrl
      supabaseFilePath = up.supabaseFilePath
    }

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
        storage_backend:  usedBackend,
        file_size:        fileSize,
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
      action: `Uploaded resource: ${title} (${usedBackend === 'drive' ? 'Google Drive' : usedBackend === 'r2' ? 'Cloudflare R2' : usedBackend === 'b2' ? 'Backblaze B2' : 'Supabase'} via chunked upload)`,
      category: 'resource', resourceId: resource.id, resourceType: 'resource',
    })

    scheduleManifestSync()
    return NextResponse.json({
      success:    true,
      resourceId: resource.id,
      fileUrl,
      storage:    usedBackend,
      message:    `✅ File uploaded to ${usedBackend === 'drive' ? 'Google Drive' : usedBackend === 'r2' ? 'Cloudflare R2' : usedBackend === 'b2' ? 'Backblaze B2' : 'Supabase Storage'}${directPublish ? ' and published' : ' and submitted for approval'}`,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Chunked upload failed' }, { status: 500 })
  }
}
