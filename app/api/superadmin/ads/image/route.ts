export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { canManageAds } from '../route'

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

// POST /api/superadmin/ads/image — multipart form with `file` field.
// Stores in the public `resources` bucket under ads/ and returns the URL.
export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!(await canManageAds(profile))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    if (!ALLOWED.includes(file.type)) {
      return NextResponse.json({ error: 'Only PNG, JPG, WebP or GIF images are allowed' }, { status: 400 })
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'Image must be under 5MB' }, { status: 400 })
    }

    const service: any = createServiceClient()
    const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : 'png'
    const safeExt = ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) ? ext : 'png'
    const path = `ads/${profile.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${safeExt}`

    const { error } = await service.storage
      .from('resources')
      .upload(path, file, { contentType: file.type, upsert: false, cacheControl: '31536000' }) as any

    if (error) {
      return NextResponse.json({ error: 'Image upload failed: ' + error.message }, { status: 500 })
    }

    const { data: urlData } = service.storage.from('resources').getPublicUrl(path)
    return NextResponse.json({ imageUrl: urlData.publicUrl, path }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
