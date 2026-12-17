import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

const BUCKET = 'resources'
const SECTION = { page_type: 'system', section_key: 'favicon' }

const ALLOWED_TYPES: Record<string, string> = {
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/png': 'png',
  'image/svg+xml': 'svg',
}

// GET — return the current favicon URL (or null)
export async function GET() {
  try {
    const service = createServiceClient()
    const { data } = await service
      .from('cms_content')
      .select('content')
      .eq('page_type', SECTION.page_type)
      .eq('section_key', SECTION.section_key)
      .eq('is_published', true)
      .maybeSingle() as any
    return NextResponse.json({ faviconUrl: data?.content || null })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — upload a new favicon (super_admin only)
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const ext = ALLOWED_TYPES[file.type]
    if (!ext) {
      return NextResponse.json({ error: 'Only ICO, PNG or SVG files are allowed' }, { status: 400 })
    }
    if (file.size > 1024 * 1024) { // 1MB max for favicon
      return NextResponse.json({ error: 'Favicon must be under 1MB' }, { status: 400 })
    }

    const service = createServiceClient()
    const filePath = `cms/favicon.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: storageError } = await service.storage
      .from(BUCKET)
      .upload(filePath, buffer, { contentType: file.type, upsert: true })

    if (storageError) {
      return NextResponse.json({ error: 'Upload failed: ' + storageError.message }, { status: 500 })
    }

    const { data: urlData } = service.storage.from(BUCKET).getPublicUrl(filePath)
    const faviconUrl = urlData.publicUrl

    // Upsert the CMS row
    const { error: upsertError } = await service.from('cms_content').upsert({
      page_type: SECTION.page_type,
      section_key: SECTION.section_key,
      title: 'Favicon',
      content: faviconUrl,
      is_published: true,
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'page_type,section_key' }) as any

    if (upsertError) {
      return NextResponse.json({ error: 'Failed to save favicon: ' + upsertError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, faviconUrl })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
