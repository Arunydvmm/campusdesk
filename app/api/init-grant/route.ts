import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET() {
  const url      = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key      = process.env.SUPABASE_SERVICE_ROLE_KEY!
  const email    = process.env.SUPER_ADMIN_EMAIL    || 'superadmin@campusdesk.com'
  const userId   = '00bde98f-168b-4a52-b040-f8764d161164'

  const sb = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  })

  // Check current profile
  const { data: current } = await sb
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single() as any

  // Force update to super_admin
  const { error: updateErr } = await sb
    .from('profiles')
    .update({ role: 'super_admin', is_active: true })
    .eq('id', userId) as any

  // Verify
  const { data: after } = await sb
    .from('profiles')
    .select('id, email, role, is_active')
    .eq('id', userId)
    .single() as any

  return NextResponse.json({
    before: current,
    updateError: updateErr?.message || null,
    after,
    success: after?.role === 'super_admin',
    message: after?.role === 'super_admin'
      ? '✅ Role updated to super_admin. Login at /superadmin-login'
      : '❌ Update failed'
  })
}
