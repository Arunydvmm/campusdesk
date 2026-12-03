import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

// Ensure admin_permissions table exists
async function ensureTable() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!

  // Try creating via REST API with raw SQL approach
  // Use the Supabase postgres endpoint
  const resp = await fetch(`${url}/rest/v1/admin_permissions?limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` }
  })

  if (resp.status === 404 || resp.status === 400) {
    // Table doesn't exist - create it via management API
    const projectRef = url.replace('https://', '').split('.')[0]
    await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        query: `
          CREATE TABLE IF NOT EXISTS admin_permissions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
            permission TEXT NOT NULL,
            granted_by UUID REFERENCES profiles(id),
            granted_at TIMESTAMPTZ DEFAULT NOW(),
            revoked_at TIMESTAMPTZ,
            is_active BOOLEAN DEFAULT TRUE,
            UNIQUE(admin_id, permission)
          );
          GRANT ALL ON admin_permissions TO service_role, authenticated, anon;
        `
      })
    })
  }
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { adminId, permission, action } = await request.json()
    if (!adminId || !permission || !action) {
      return NextResponse.json({ error: 'adminId, permission and action required' }, { status: 400 })
    }

    const service = createServiceClient()

    // Test if table exists first
    const { error: testErr } = await service
      .from('admin_permissions')
      .select('id')
      .limit(1) as any

    if (testErr?.message?.includes('does not exist') || testErr?.message?.includes('relation')) {
      // Table missing — try to create it
      await ensureTable()

      // Retry after creation
      await new Promise(r => setTimeout(r, 1000))
    }

    if (action === 'grant') {
      const { error } = await service.from('admin_permissions').upsert({
        admin_id: adminId,
        permission,
        granted_by: profile.id,
        granted_at: new Date().toISOString(),
        is_active: true,
        revoked_at: null
      }, { onConflict: 'admin_id,permission' }) as any

      if (error) {
        return NextResponse.json({
          error: error.message,
          hint: 'Run this SQL in Supabase SQL Editor: CREATE TABLE IF NOT EXISTS admin_permissions (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), admin_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, permission TEXT NOT NULL, granted_by UUID REFERENCES profiles(id), granted_at TIMESTAMPTZ DEFAULT NOW(), revoked_at TIMESTAMPTZ, is_active BOOLEAN DEFAULT TRUE, UNIQUE(admin_id, permission)); GRANT ALL ON admin_permissions TO service_role;'
        }, { status: 500 })
      }
    } else if (action === 'revoke') {
      const { error } = await service.from('admin_permissions')
        .update({ is_active: false, revoked_at: new Date().toISOString() })
        .eq('admin_id', adminId)
        .eq('permission', permission) as any

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }
    }

    try {
      await logActivity({
        adminId: profile.id, adminName: profile.full_name,
        action: `${action === 'grant' ? 'Granted' : 'Revoked'} permission: ${permission}`,
        category: 'permission', resourceId: adminId, resourceType: 'admin_permission',
      })
    } catch { /* log failure non-fatal */ }

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
