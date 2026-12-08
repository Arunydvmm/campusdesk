export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { getAdminPermissions, logActivity } from '@/lib/permissions'

export const AD_PLACEMENTS = [
  'homepage_top', 'homepage_sidebar', 'homepage_bottom',
  'resource_sidebar', 'resource_bottom', 'in_content',
] as const

export type AdPlacement = typeof AD_PLACEMENTS[number]

// Super admin, or admin with manage_ads permission
export async function canManageAds(profile: any): Promise<boolean> {
  if (!profile) return false
  if (profile.role === 'super_admin') return true
  if (profile.role !== 'admin') return false
  const perms = await getAdminPermissions(profile.id)
  return perms.includes('manage_ads')
}

export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!(await canManageAds(profile))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const service: any = createServiceClient()
    const { data, error } = await service
      .from('advertisements')
      .select('*')
      .order('placement')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false }) as any
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data || [])
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!(await canManageAds(profile))) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const title       = String(body.title || '').trim()
    const imageUrl    = String(body.image_url || body.imageUrl || '').trim()
    const adCode      = String(body.ad_code || body.adCode || '').trim() || null
    const adNetwork   = String(body.ad_network || body.adNetwork || '').trim() || null
    const destUrl     = String(body.destination_url || body.destinationUrl || '').trim()
    const placement   = String(body.placement || '') as AdPlacement
    const description = String(body.description || '').trim() || null
    const priority    = Number(body.priority) || 0
    const startDate   = body.start_date || body.startDate || null
    const endDate     = body.end_date || body.endDate || null
    const isActive    = body.is_active !== undefined ? !!body.is_active : body.isActive !== undefined ? !!body.isActive : true

    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 })
    if (!imageUrl && !adCode) {
      return NextResponse.json({ error: 'Provide an image upload or ad network code' }, { status: 400 })
    }
    if (!adCode) {
      if (!destUrl) return NextResponse.json({ error: 'Destination URL is required for image ads' }, { status: 400 })
      if (!/^https?:\/\//.test(destUrl)) return NextResponse.json({ error: 'Destination URL must start with http:// or https://' }, { status: 400 })
    } else if (destUrl && !/^https?:\/\//.test(destUrl)) {
      return NextResponse.json({ error: 'Destination URL must start with http:// or https://' }, { status: 400 })
    }
    if (!AD_PLACEMENTS.includes(placement)) {
      return NextResponse.json({ error: `placement must be one of: ${AD_PLACEMENTS.join(', ')}` }, { status: 400 })
    }
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 })
    }

    const service: any = createServiceClient()
    const { data, error } = await service
      .from('advertisements')
      .insert({
        title,
        description,
        image_url:       imageUrl || null,
        ad_code:         adCode,
        ad_network:      adNetwork,
        destination_url: destUrl || '#',
        placement,
        priority,
        start_date:      startDate,
        end_date:        endDate,
        is_active:       isActive,
        created_by:      profile.id,
      })
      .select()
      .single() as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: `Created ad: ${title} (${placement})`,
      category: 'content', resourceId: data.id, resourceType: 'advertisement',
    })

    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
