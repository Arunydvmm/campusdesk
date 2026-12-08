export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'
import { canManageAds, AD_PLACEMENTS } from '../route'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!(await canManageAds(profile))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { id } = await params
    const body = await request.json()

    const patch: any = {}
    if (body.title !== undefined) {
      const t = String(body.title).trim()
      if (!t) return NextResponse.json({ error: 'Title cannot be empty' }, { status: 400 })
      patch.title = t
    }
    if (body.description !== undefined) patch.description = String(body.description).trim() || null
    if (body.ad_code !== undefined || body.adCode !== undefined) {
      patch.ad_code = String(body.ad_code || body.adCode || '').trim() || null
    }
    if (body.ad_network !== undefined || body.adNetwork !== undefined) {
      patch.ad_network = String(body.ad_network || body.adNetwork || '').trim() || null
    }
    if (body.image_url !== undefined || body.imageUrl !== undefined) {
      patch.image_url = String(body.image_url || body.imageUrl).trim() || null
    }
    if (body.destination_url !== undefined || body.destinationUrl !== undefined) {
      const u = String(body.destination_url || body.destinationUrl).trim()
      if (u && !/^https?:\/\//.test(u)) return NextResponse.json({ error: 'Destination URL must start with http:// or https://' }, { status: 400 })
      patch.destination_url = u || null
    }
    if (body.placement !== undefined) {
      if (!AD_PLACEMENTS.includes(body.placement)) {
        return NextResponse.json({ error: 'Invalid placement' }, { status: 400 })
      }
      patch.placement = body.placement
    }
    if (body.priority !== undefined) patch.priority = Number(body.priority) || 0
    if (body.start_date !== undefined || body.startDate !== undefined) patch.start_date = body.start_date || body.startDate || null
    if (body.end_date !== undefined || body.endDate !== undefined) patch.end_date = body.end_date || body.endDate || null
    if (body.is_active !== undefined || body.isActive !== undefined) patch.is_active = body.is_active !== undefined ? !!body.is_active : !!body.isActive

    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 })
    }
    patch.updated_at = new Date().toISOString()

    const service: any = createServiceClient()
    const { data, error } = await service
      .from('advertisements')
      .update(patch)
      .eq('id', id)
      .select()
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (!data) return NextResponse.json({ error: 'Ad not found' }, { status: 404 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Updated ad: ${data.title} (${patch.is_active === false ? 'deactivated' : patch.is_active === true ? 'activated' : 'edited'})`,
      category: 'content', resourceId: id, resourceType: 'advertisement',
    })

    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const profile = await getUserProfile() as any
    if (!(await canManageAds(profile))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { id } = await params
    const service: any = createServiceClient()

    const { data: ad } = await service.from('advertisements').select('title, image_url').eq('id', id).maybeSingle() as any
    if (!ad) return NextResponse.json({ error: 'Ad not found' }, { status: 404 })

    const { error } = await service.from('advertisements').delete().eq('id', id) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    // Best-effort cleanup of the stored image (ads/ prefix in resources bucket)
    try {
      const m = String(ad.image_url || '').match(/\/storage\/v1\/object\/public\/resources\/(.+)$/)
      if (m && m[1].startsWith('ads/')) {
        await service.storage.from('resources').remove([decodeURIComponent(m[1])])
      }
    } catch {}

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Deleted ad: ${ad.title}`,
      category: 'content', resourceId: id, resourceType: 'advertisement',
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
