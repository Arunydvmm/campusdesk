import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'

const BUCKET = 'resources'
const SECTION = { page_type: 'home', section_key: 'hero_image' }

const ALLOWED_TYPES: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/gif': 'gif',
}

// GET — return the current hero image URL (or null)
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
    return NextResponse.json({ imageUrl: data?.content || null })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

// POST — upload a new hero image (super_admin only)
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
      return NextResponse.json({ error: 'Only PNG, JPG, WebP, SVG or GIF images are allowed' }, { status: 400 })
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'Image must be under 5MB' }, { status: 400 })
    }

    const service = createServiceClient()
    const filePath = `cms/hero-${Date.now()}.${ext}`
    const buffer = Buffer.from(await file.arrayBuffer())

    const { error: storageError } = await service.storage
      .from(BUCKET)
      .upload(filePath, buffer, { contentType: file.type, upsert: false })

    if (storageError) {
      return NextResponse.json({ error: 'Upload failed: ' + storageError.message }, { status: 500 })
    }

    const { data: urlData } = service.storage.from(BUCKET).getPublicUrl(filePath)
    const imageUrl = urlData.publicUrl

    // Upsert the CMS row (no unique constraint guaranteed, so select-then-write)
    const { data: existing } = await service
      .from('cms_content')
      .select('id')
      .eq('page_type', SECTION.page_type)
      .eq('section_key', SECTION.section_key)
      .maybeSingle() as any

    if (existing?.id) {
      await service.from('cms_content').update({
        title: 'Hero Image',
        content: imageUrl,
        is_published: true,
        published_by: profile.id,
        published_at: new Date().toISOString(),
        updated_by: profile.id,
        updated_at: new Date().toISOString(),
      }).eq('id', existing.id) as any
    } else {
      await service.from('cms_content').insert({
        page_type: SECTION.page_type,
        section_key: SECTION.section_key,
        title: 'Hero Image',
        content: imageUrl,
        is_published: true,
        published_by: profile.id,
        published_at: new Date().toISOString(),
        updated_by: profile.id,
      }) as any
    }

    return NextResponse.json({ success: true, imageUrl })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
