import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions } from '@/lib/permissions'

// Upload a PDF to Google Drive and return the file URL
async function uploadToDrive(file: Buffer, filename: string, mimeType: string): Promise<string> {
  const clientId     = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN
  const folderId     = process.env.GOOGLE_DRIVE_FOLDER_ID

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error('Google Drive credentials not configured. Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN to environment variables.')
  }

  // 1. Get access token using refresh token
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id:     clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type:    'refresh_token',
    }),
  })
  const tokenData = await tokenRes.json()
  if (!tokenData.access_token) throw new Error('Failed to get Google access token: ' + JSON.stringify(tokenData))
  const accessToken = tokenData.access_token

  // 2. Upload file to Google Drive using multipart upload
  const metadata = {
    name: filename,
    mimeType,
    ...(folderId ? { parents: [folderId] } : {}),
  }

  const boundary = 'campusdesk_boundary_' + Date.now()
  const metaPart = `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`
  const filePart = `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`
  const closing  = `\r\n--${boundary}--`

  const metaBytes  = Buffer.from(metaPart, 'utf-8')
  const filePartBytes = Buffer.from(filePart, 'utf-8')
  const closingBytes  = Buffer.from(closing, 'utf-8')
  const body = Buffer.concat([metaBytes, filePartBytes, file, closingBytes])

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink,webContentLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': body.length.toString(),
      },
      body,
    }
  )
  const uploadData = await uploadRes.json()
  if (!uploadData.id) throw new Error('Drive upload failed: ' + JSON.stringify(uploadData))

  // 3. Make file publicly readable
  await fetch(`https://www.googleapis.com/drive/v3/files/${uploadData.id}/permissions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ role: 'reader', type: 'anyone' }),
  })

  // Return direct download link
  return `https://drive.google.com/uc?export=download&id=${uploadData.id}`
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || (profile.role !== 'admin' && profile.role !== 'super_admin')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    if (profile.role !== 'super_admin') {
      const perms = await getAdminPermissions(profile.id)
      if (!perms.includes('upload_resources')) {
        return NextResponse.json({ error: 'You do not have upload_resources permission' }, { status: 403 })
      }
    }

    const formData = await request.formData()
    const file     = formData.get('file') as File | null
    const title    = formData.get('title') as string
    const description = formData.get('description') as string
    const resourceTypeId = formData.get('resourceTypeId') as string
    const universityId   = formData.get('universityId') as string || null
    const courseId       = formData.get('courseId') as string || null
    const semesterId     = formData.get('semesterId') as string || null
    const subjectId      = formData.get('subjectId') as string || null
    const year           = formData.get('year') as string || null
    const tagsRaw        = formData.get('tags') as string || ''
    const tags = tagsRaw.split(',').map(t => t.trim()).filter(Boolean)

    if (!file)  return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!resourceTypeId) return NextResponse.json({ error: 'Resource type is required' }, { status: 400 })

    // Validate file
    if (file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Only PDF files are allowed' }, { status: 400 })
    }
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: 'File must be under 50MB' }, { status: 400 })
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Upload to Google Drive
    const safeFilename = title.replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + Date.now() + '.pdf'
    let fileUrl: string
    let driveUploaded = false

    try {
      fileUrl = await uploadToDrive(buffer, safeFilename, 'application/pdf')
      driveUploaded = true
    } catch (driveErr: any) {
      // If Drive not configured, store as pending with placeholder
      console.error('Drive upload failed:', driveErr.message)
      fileUrl = `pending-drive-upload-${Date.now()}.pdf`
    }

    // Save resource to database
    const service = createServiceClient()
    const { data: resource, error: dbErr } = await service
      .from('resources')
      .insert({
        title,
        description: description || null,
        university_id:    universityId,
        course_id:        courseId,
        semester_id:      semesterId,
        subject_id:       subjectId,
        resource_type_id: resourceTypeId,
        year:             year || null,
        tags:             tags.length > 0 ? tags : null,
        file_url:         fileUrl,
        file_size:        file.size,
        status:           'pending',
        uploaded_by:      profile.id,
        is_published:     false,
      })
      .select()
      .single() as any

    if (dbErr) return NextResponse.json({ error: dbErr.message }, { status: 500 })

    // Create approval request
    await service.from('approvals').insert({
      entity_type:   'resource',
      entity_id:     resource.id,
      requested_by:  profile.id,
      status:        'pending',
      requested_at:  new Date().toISOString(),
    }) as any

    return NextResponse.json({
      success: true,
      resourceId:    resource.id,
      driveUploaded,
      fileUrl,
      message: driveUploaded
        ? '✅ Uploaded to Google Drive and submitted for approval'
        : '⚠️ Saved (Drive not configured). Submitted for approval.',
    })

  } catch (e: any) {
    console.error('Upload error:', e)
    return NextResponse.json({ error: e.message || 'Upload failed' }, { status: 500 })
  }
}
