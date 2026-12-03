import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/server'
import { cache } from 'react'

export const getSession = cache(async () => {
  try {
    const supabase = await createClient()
    const { data: { session } } = await supabase.auth.getSession()
    return session
  } catch { return null }
})

export const getCurrentUser = cache(async () => {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    return user
  } catch { return null }
})

export const getUserProfile = cache(async () => {
  try {
    const user = await getCurrentUser()
    if (!user) return null

    // Use service role to bypass RLS on profiles table
    const service = createServiceClient()
    const { data: profile } = await service
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single() as any

    return profile || null
  } catch { return null }
})

export const getUserRole = cache(async () => {
  try {
    const profile = await getUserProfile() as any
    return profile?.role || null
  } catch { return null }
})

export const isSuperAdmin = cache(async () => {
  try {
    const profile = await getUserProfile() as any
    return profile?.role === 'super_admin' && profile?.is_active === true
  } catch { return false }
})

export const isAdmin = cache(async () => {
  try {
    const profile = await getUserProfile() as any
    return profile?.role === 'admin' && profile?.is_active === true
  } catch { return false }
})

export const isStudent = cache(async () => {
  try {
    const profile = await getUserProfile() as any
    return profile?.role === 'student' && profile?.is_active === true
  } catch { return false }
})
