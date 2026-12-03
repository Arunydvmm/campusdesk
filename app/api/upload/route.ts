import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'

export async function POST(request: Request) {
  try {
    // Auth check
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Permission check for admins
    if (profile.role !== 'super_admin') {
      const perms = await getAdminPermissions(profile.id)
      if (!perms.includes('upload_resources')) {
        return NextResponse.json({ error: 'You need the upload_resources permission' }, { status: 403 })
      }
    }

    const formData = await request.formData()
    const file     = formData.get('file') as File | null
    const title    = formData.get('title') as string
    const description    = formData.get('description') as string || ''
    const resourceTypeId = formData.get('resourceTypeId') as string
    const universityId   = formData.get('universityId') as string || null
    const courseId       = formData.get('courseId') as string || null
    const semesterId     = formData.get('semesterId') as string || null
    const subjectId      = formData.get('subjectId') as string || null
    const year           = formData.get('year') as string || null
    const tagsRaw        = formData.get('tags') as string || ''
    const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean)

    if (!file)           return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!title)          return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!resourceTypeId) return NextResponse.json({ error: 'Resource type is required' }, { status: 400 })

    // Validate file
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
    }
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be under 50MB' }, { status: 400 })
    }

    const service = createServiceClient()

    // Upload to Supabase Storage
    const fileExt  = 'pdf'
    const safeName = title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)
    const filePath = `${profile.id}/${Date.now()}_${safeName}.${fileExt}`

    const arrayBuffer = await file.arrayBuffer()
    const buffer      = Buffer.from(arrayBuffer)

    const { data: storageData, error: storageError } = await service.storage
      .from('resources')
      .upload(filePath, buffer, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (storageError) {
      // If bucket doesn't exist, give clear instructions
      if (storageError.message.includes('Bucket not found') || storageError.message.includes('bucket')) {
        return NextResponse.json({
          error: 'Storage bucket not set up yet.',
          setup: 'Go to Supabase → Storage → Create bucket named "resources" with Public access ON',
        }, { status: 500 })
      }
      return NextResponse.json({ error: 'File upload failed: ' + storageError.message }, { status: 500 })
    }

    // Get public URL
    const { data: urlData } = service.storage
      .from('resources')
      .getPublicUrl(filePath)

    const fileUrl = urlData.publicUrl

    // Save resource record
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
        file_size:        file.size,
        status:           'pending',
        uploaded_by:      profile.id,
        is_published:     false,
        view_count:       0,
        download_count:   0,
      })
      .select()
      .single() as any

    if (dbErr) {
      // Clean up uploaded file if DB insert fails
      await service.storage.from('resources').remove([filePath])
      return NextResponse.json({ error: dbErr.message }, { status: 500 })
    }

    // Create approval request
    await service.from('approvals').insert({
      entity_type:  'resource',
      entity_id:    resource.id,
      requested_by: profile.id,
      status:       'pending',
      requested_at: new Date().toISOString(),
    }) as any

    return NextResponse.json({
      success:    true,
      resourceId: resource.id,
      fileUrl,
      message:    '✅ File uploaded and submitted for Super Admin approval',
    })

  } catch (e: any) {
    console.error('Upload error:', e)
    return NextResponse.json({ error: e.message || 'Upload failed' }, { status: 500 })
  }
}
