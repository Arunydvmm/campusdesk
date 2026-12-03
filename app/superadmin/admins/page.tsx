export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import AdminsClient from './AdminsClient'

export default async function AdminsPage() {
  const profile = await getUserProfile() as any
  if (!profile || profile.role !== 'super_admin') redirect('/superadmin-login')

  let admins: any[] = []
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('profiles')
      .select('id, email, full_name, is_active, created_at, updated_at')
      .eq('role', 'admin')
      .order('created_at', { ascending: false }) as any
    admins = data || []
  } catch {}

  return <AdminsClient admins={admins} />
}
