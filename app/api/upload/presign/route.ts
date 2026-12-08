import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'
import { isB2Configured, buildB2Key, b2PublicUrl, getB2PresignedPutUrl } from '@/lib/services/b2'

/**
 * Step 1 of direct-to-B2 upload: returns a presigned PUT URL so the browser
 * uploads the PDF straight to Backblaze, bypassing Vercel's ~4.5MB body limit.
 * The file is NOT registered yet — call /api/upload/complete afterwards.
 */
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (profile.role !== 'super_admin') {
      const perms = await getAdminPermissions(profile.id)
      if (!perms.includes('upload_resources')) {
        return NextResponse.json({ error: 'You need the upload_resources permission' }, { status: 403 })
      }
    }
    if (!isB2Configured()) {
      return NextResponse.json({ error: 'Backblaze B2 is not configured' }, { status: 400 })
    }

    const body = await request.json()
    const title    = (body.title || '').trim()
    const fileName = (body.fileName || 'file.pdf').trim()
    const fileSize = Number(body.fileSize) || 0

    if (!title)          return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!body.resourceTypeId) return NextResponse.json({ error: 'Resource type is required' }, { status: 400 })
    if (fileSize > 50 * 1024 * 1024) return NextResponse.json({ error: 'File must be under 50MB' }, { status: 400 })

    const service = createServiceClient()

    // Resolve academic names for the organized key prefix
    let academic: { courseName?: string; semesterName?: string; subjectName?: string; resourceTypeName?: string } = {}
    try {
      const [course, semester, subject, rtype] = await Promise.all([
        body.courseId   ? service.from('courses').select('name').eq('id', body.courseId).single()    : Promise.resolve({ data: null } as any),
        body.semesterId ? service.from('semesters').select('name').eq('id', body.semesterId).single() : Promise.resolve({ data: null } as any),
        body.subjectId  ? service.from('subjects').select('name').eq('id', body.subjectId).single()  : Promise.resolve({ data: null } as any),
        service.from('resource_types').select('name').eq('id', body.resourceTypeId).single(),
      ]) as any[]
      academic = {
        courseName:       course?.data?.name || 'General',
        semesterName:     semester?.data?.name || undefined,
        subjectName:      subject?.data?.name || undefined,
        resourceTypeName: rtype?.data?.name || undefined,
      }
    } catch {}

    const key = buildB2Key({ fileName, ...academic })
    const uploadUrl = await getB2PresignedPutUrl(key, 'application/pdf')

    return NextResponse.json({ uploadUrl, fileUrl: b2PublicUrl(key), key })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Presign failed' }, { status: 500 })
  }
}
