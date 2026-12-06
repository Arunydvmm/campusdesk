import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { isDriveConfigured, uploadResourceFile, extractDriveFileId, deleteFile } from '@/lib/services/google-drive'
import { isR2Configured, uploadResourceToR2, extractR2Key, deleteFromR2 } from '@/lib/services/r2'
import { isB2Configured, uploadResourceToB2, extractB2Key, deleteFromB2 } from '@/lib/services/b2'
import { logActivity } from '@/lib/permissions'
import { scheduleManifestSync } from '@/lib/manifest-sync'

// PATCH /api/superadmin/resources/[id] — super_admin only.
// Edits metadata WITHOUT resetting approval/publish status, and optionally replaces the PDF.
// Works on pending, approved and published resources.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden — super admin only' }, { status: 403 })
    }

    const { id } = await params
    const service = createServiceClient()

    const { data: resource } = await service
      .from('resources')
      .select('id, file_url, storage_backend')
      .eq('id', id)
      .single() as any
    if (!resource) return NextResponse.json({ error: 'Resource not found' }, { status: 404 })

    const contentType = request.headers.get('content-type') || ''
    let update: Record<string, any> = { updated_at: new Date().toISOString() }
    let newFilePath: string | null = null
    let oldFilePath: string | null = null
    let newDriveFileId: string | null = null
    let oldDriveFileId: string | null = extractDriveFileId(resource.file_url)
    let newR2Key: string | null = null
    const oldR2Key: string | null = extractR2Key(resource.file_url)
    let newB2Key: string | null = null
    const oldB2Key: string | null = extractB2Key(resource.file_url)
    // Replacement goes to the same backend as the existing file
    const useDriveForReplace = !!oldDriveFileId ? isDriveConfigured() : false
    const useR2ForReplace = !oldDriveFileId && !oldB2Key && !!oldR2Key ? isR2Configured() : false
    const useB2ForReplace = !oldDriveFileId && !oldR2Key && !!oldB2Key ? isB2Configured() : false

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('file') as File | null

      const title       = (formData.get('title') as string || '').trim()
      const description = (formData.get('description') as string || '').trim()
      const year        = formData.get('year') as string || null
      const tagsRaw     = (formData.get('tags') as string || '').trim()
      const subjectId   = formData.get('subjectId') as string || null
      const semesterId  = formData.get('semesterId') as string || null
      const courseId    = formData.get('courseId') as string || null
      const universityId = formData.get('universityId') as string || null
      const resourceTypeId = formData.get('resourceTypeId') as string || null

      if (title) update.title = title
      update.description = description || null
      update.year = year ? parseInt(year, 10) || null : null
      update.tags = tagsRaw ? tagsRaw.split(',').map((t: string) => t.trim()).filter(Boolean) : null
      if (subjectId !== null)    update.subject_id = subjectId || null
      if (semesterId !== null)   update.semester_id = semesterId || null
      if (courseId !== null)     update.course_id = courseId || null
      if (universityId !== null) update.university_id = universityId || null
      if (resourceTypeId)        update.resource_type_id = resourceTypeId

      if (file && file.size > 0) {
        if (file.type !== 'application/pdf') {
          return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
        }
        if (file.size > 50 * 1024 * 1024) {
          return NextResponse.json({ error: 'File must be under 50MB' }, { status: 400 })
        }
        const buffer = Buffer.from(await file.arrayBuffer())
        if (buffer.slice(0, 5).toString('latin1') !== '%PDF-') {
          return NextResponse.json({ error: 'File content is not a valid PDF' }, { status: 400 })
        }
        let replacedViaCloud = false
        if (useB2ForReplace) {
          try {
            const safeName = `${Date.now()}_${(title || 'resource').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`
            const result = await uploadResourceToB2({ fileName: safeName, fileBuffer: buffer })
            update.file_url = result.fileUrl
            update.file_size = file.size
            update.file_name = file.name
            update.storage_backend = 'b2'
            newB2Key = result.fileId
            replacedViaCloud = true
          } catch (b2Err: any) {
            console.error('B2 replace failed, falling back to Supabase Storage:', b2Err?.message || b2Err)
          }
        }
        if (!replacedViaCloud && useR2ForReplace) {
          try {
            const safeName = `${Date.now()}_${(title || 'resource').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`
            const result = await uploadResourceToR2({ fileName: safeName, fileBuffer: buffer })
            update.file_url = result.fileUrl
            update.file_size = file.size
            update.file_name = file.name
            update.storage_backend = 'r2'
            newR2Key = result.fileId
            replacedViaCloud = true
          } catch (r2Err: any) {
            console.error('R2 replace failed, falling back to Supabase Storage:', r2Err?.message || r2Err)
          }
        }
        if (!replacedViaCloud && useDriveForReplace) {
          try {
            const safeName = `${Date.now()}_${(title || 'resource').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`
            const result = await uploadResourceFile({ fileName: safeName, fileBuffer: buffer })
            update.file_url = result.fileUrl
            update.file_size = file.size
            update.file_name = file.name
            update.storage_backend = 'drive'
            newDriveFileId = result.fileId
            replacedViaCloud = true
          } catch (driveErr: any) {
            console.error('Drive replace failed, falling back to Supabase Storage:', driveErr?.message || driveErr)
          }
        }
        if (!replacedViaCloud) {
          const safeName = (title || 'resource').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)
          newFilePath = `cms-edits/${Date.now()}_${safeName}.pdf`
          const { error: upErr } = await service.storage
            .from('resources')
            .upload(newFilePath, buffer, { contentType: 'application/pdf', upsert: false })
          if (upErr) return NextResponse.json({ error: 'File upload failed: ' + upErr.message }, { status: 500 })
          const { data: urlData } = service.storage.from('resources').getPublicUrl(newFilePath)
          update.file_url = urlData.publicUrl
          update.file_size = file.size
          update.file_name = file.name
          update.storage_backend = 'supabase'
          if (resource.file_url?.includes('/storage/v1/object/public/resources/')) {
            oldFilePath = decodeURIComponent(resource.file_url.split('/storage/v1/object/public/resources/')[1])
          }
        }
      }
    } else {
      const body = await request.json()
      const { title, description, year, tags, subject_id, semester_id, course_id, university_id, resource_type_id } = body
      if (title !== undefined) update.title = title
      if (description !== undefined) update.description = description || null
      if (year !== undefined) update.year = year ? parseInt(year, 10) || null : null
      if (tags !== undefined) update.tags = Array.isArray(tags) ? tags : null
      if (subject_id !== undefined) update.subject_id = subject_id || null
      if (semester_id !== undefined) update.semester_id = semester_id || null
      if (course_id !== undefined) update.course_id = course_id || null
      if (university_id !== undefined) update.university_id = university_id || null
      if (resource_type_id !== undefined) update.resource_type_id = resource_type_id || null
    }

    const { data: updated, error } = await service
      .from('resources')
      .update(update)
      .eq('id', id)
      .select('id, title, status, is_published')
      .single() as any

    if (error) {
      if (newFilePath) await service.storage.from('resources').remove([newFilePath]).catch(() => {})
      if (newDriveFileId) await deleteFile(newDriveFileId).catch(() => {})
      if (newR2Key) await deleteFromR2(newR2Key).catch(() => {})
      if (newB2Key) await deleteFromB2(newB2Key).catch(() => {})
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // Best-effort cleanup of the replaced file
    if (oldFilePath) {
      try { await service.storage.from('resources').remove([oldFilePath]) } catch {}
    }
    if (oldDriveFileId && oldDriveFileId !== newDriveFileId) {
      try { await deleteFile(oldDriveFileId) } catch {}
    }
    if (oldR2Key && oldR2Key !== newR2Key) {
      try { await deleteFromR2(oldR2Key) } catch {}
    }
    if (oldB2Key && oldB2Key !== newB2Key) {
      try { await deleteFromB2(oldB2Key) } catch {}
    }

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Edited resource${newDriveFileId || newFilePath ? ' (file replaced)' : ''}: ${updated?.title || id}`,
      category: 'resource', resourceId: id, resourceType: 'resource',
    })

    scheduleManifestSync()
    return NextResponse.json({ success: true, resource: updated })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
