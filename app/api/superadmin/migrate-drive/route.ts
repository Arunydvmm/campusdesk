import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import {
  isDriveConfigured,
  extractDriveFileId,
  getFileParents,
  moveFileToParents,
  ensureAnyoneCanRead,
  createAcademicFolderStructure,
} from '@/lib/services/google-drive'
import { storageBackend } from '@/lib/utils'
import { logActivity } from '@/lib/permissions'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

async function requireSuperAdmin() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') return null
  return profile
}

// GET — list resources whose files live on Google Drive, with current folder info
export async function GET() {
  try {
    const profile = await requireSuperAdmin()
    if (!profile) return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })

    const service = createServiceClient()
    const { data, error } = await service
      .from('resources')
      .select('id, title, file_url, storage_backend, course_id, semester_id, subject_id, resource_type_id')
      .order('created_at', { ascending: false }) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const driveItems = (data || []).filter((r: any) => {
      if (storageBackend(r.storage_backend, r.file_url) !== 'drive') return false
      return !!extractDriveFileId(r.file_url)
    })

    // Resolve academic names for display + folder targeting
    const ids = (key: string) => [...new Set(driveItems.map((r: any) => r[key]).filter(Boolean))]
    const [courses, semesters, subjects, rtypes] = await Promise.all([
      ids('course_id').length   ? service.from('courses').select('id, name').in('id', ids('course_id'))         : Promise.resolve({ data: [] } as any),
      ids('semester_id').length ? service.from('semesters').select('id, name').in('id', ids('semester_id'))   : Promise.resolve({ data: [] } as any),
      ids('subject_id').length  ? service.from('subjects').select('id, name').in('id', ids('subject_id'))     : Promise.resolve({ data: [] } as any),
      ids('resource_type_id').length ? service.from('resource_types').select('id, name').in('id', ids('resource_type_id')) : Promise.resolve({ data: [] } as any),
    ]) as any[]

    const lookup = (rows: any[]) => Object.fromEntries((rows || []).map((r: any) => [r.id, r.name]))
    const courseMap = lookup(courses.data), semMap = lookup(semesters.data)
    const subjMap = lookup(subjects.data), typeMap = lookup(rtypes.data)

    // Best-effort current location via Drive API (parallel, failures tolerated)
    const items = await Promise.all(driveItems.map(async (r: any) => {
      const fileId = extractDriveFileId(r.file_url)
      let location: string | null = null
      let locationError: string | null = null
      try {
        const parents = await getFileParents(fileId!)
        location = parents.map(p => p.name).join(' / ') || '(Drive root)'
      } catch (e: any) {
        locationError = e?.message || 'Cannot access file'
      }
      return {
        id: r.id,
        title: r.title,
        fileId,
        location,
        locationError,
        target: [
          courseMap[r.course_id] || 'General',
          semMap[r.semester_id],
          subjMap[r.subject_id],
          typeMap[r.resource_type_id],
        ].filter(Boolean).join(' / '),
      }
    }))

    return NextResponse.json({ items, driveConfigured: isDriveConfigured() })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST { resourceId } — move one resource's Drive file into the academic folder structure
export async function POST(request: Request) {
  try {
    const profile = await requireSuperAdmin()
    if (!profile) return NextResponse.json({ error: 'Super admin access required' }, { status: 403 })
    if (!isDriveConfigured()) {
      return NextResponse.json({ error: 'Google Drive is not configured' }, { status: 400 })
    }

    const { resourceId } = await request.json()
    if (!resourceId) return NextResponse.json({ error: 'resourceId is required' }, { status: 400 })

    const service = createServiceClient()
    const { data: resource } = await service
      .from('resources')
      .select('id, title, file_url, storage_backend, course_id, semester_id, subject_id, resource_type_id')
      .eq('id', resourceId)
      .single() as any

    if (!resource) return NextResponse.json({ error: 'Resource not found' }, { status: 404 })

    const fileId = extractDriveFileId(resource.file_url)
    if (!fileId || storageBackend(resource.storage_backend, resource.file_url) !== 'drive') {
      return NextResponse.json({ error: 'Resource is not stored on Google Drive' }, { status: 400 })
    }

    // Resolve academic names for the target folder
    const [course, semester, subject, rtype] = await Promise.all([
      resource.course_id   ? service.from('courses').select('name').eq('id', resource.course_id).single()        : Promise.resolve({ data: null } as any),
      resource.semester_id ? service.from('semesters').select('name').eq('id', resource.semester_id).single()     : Promise.resolve({ data: null } as any),
      resource.subject_id  ? service.from('subjects').select('name').eq('id', resource.subject_id).single()       : Promise.resolve({ data: null } as any),
      service.from('resource_types').select('name').eq('id', resource.resource_type_id).single(),
    ]) as any[]

    const targetFolderId = await createAcademicFolderStructure({
      courseName:       course?.data?.name || 'General',
      semesterName:     semester?.data?.name || undefined,
      subjectName:      subject?.data?.name || undefined,
      resourceTypeName: rtype?.data?.name || undefined,
    })

    const parents = await getFileParents(fileId)
    if (parents.some(p => p.id === targetFolderId)) {
      return NextResponse.json({ success: true, alreadyInPlace: true, resourceId, location: parents.map(p => p.name).join(' / ') })
    }

    await moveFileToParents(fileId, targetFolderId, parents.map(p => p.id))
    await ensureAnyoneCanRead(fileId)

    // file_url contains the Drive file ID which does not change on move — no DB update needed
    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Moved Drive file for: ${resource.title}`,
      category: 'resource', resourceId: resource.id, resourceType: 'resource',
    })

    return NextResponse.json({
      success: true,
      resourceId,
      from: parents.map(p => p.name).join(' / ') || '(root)',
      to: [course?.data?.name || 'General', semester?.data?.name, subject?.data?.name, rtype?.data?.name].filter(Boolean).join(' / '),
    })
  } catch (e: any) {
    const msg = e?.message || 'Migration failed'
    const hint = /storageQuotaExceeded|insufficient.*permission|not.*authorized|404/i.test(msg)
      ? ' — if this persists, share your OLD Drive folder with the service account email as Editor'
      : ''
    return NextResponse.json({ error: msg + hint }, { status: 500 })
  }
}
