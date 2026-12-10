import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getUserProfile } from '@/lib/auth/session'

export async function GET() {
  // Diagnostic endpoint — exposes table names, row counts and the
  // super admin's email. Super admin only.
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  if (!url || !key) return NextResponse.json({ error: 'Missing env vars' }, { status: 500 })

  const sb = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { apikey: key, Authorization: `Bearer ${key}` } }
  })

  const tables = ['profiles','resources','universities','courses','semesters',
    'subjects','resource_types','approvals','bookmarks','downloads',
    'notifications','cms_content','admin_permissions','activity_logs',
    'login_history','queries','query_responses','advertisements','academic_imports','academic_import_logs']

  const results: Record<string, any> = {}
  for (const t of tables) {
    const { count, error } = await sb.from(t).select('*', { count: 'exact', head: true }) as any
    results[t] = error ? `❌ ${error.message}` : `✅ ${count} rows`
  }

  // Check super admin
  const { data: sa } = await sb.from('profiles').select('id,email,role,is_active').eq('role','super_admin').maybeSingle() as any

  return NextResponse.json({ tables: results, superAdmin: sa || '❌ Not found' })
}
