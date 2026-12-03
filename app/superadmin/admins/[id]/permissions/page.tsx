export const dynamic = 'force-dynamic'

import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import { ALL_PERMISSIONS, PERMISSION_LABELS } from '@/lib/permissions'
import PermissionsClient from './PermissionsClient'

export default async function PermissionsPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  const { id } = await params

  let admin: any = null
  let activePerms: string[] = []
  let tableExists = false

  try {
    const service = createServiceClient()

    // Get admin profile
    const { data: adminData } = await service
      .from('profiles')
      .select('id, full_name, email, is_active')
      .eq('id', id)
      .single() as any
    admin = adminData

    // Try to get permissions — will fail if table doesn't exist
    const { data: permsData, error: permsErr } = await service
      .from('admin_permissions')
      .select('permission')
      .eq('admin_id', id)
      .eq('is_active', true) as any

    if (!permsErr) {
      tableExists = true
      activePerms = (permsData || []).map((p: any) => p.permission)
    }
  } catch {}

  if (!admin) redirect('/superadmin/admins')

  return (
    <PermissionsClient
      admin={admin}
      activePerms={activePerms}
      allPermissions={ALL_PERMISSIONS}
      labels={PERMISSION_LABELS as Record<string, string>}
      grantedBy={profile.id}
      tableExists={tableExists}
    />
  )
}
