import { createClient } from '@/lib/supabase/server'
import { cache } from 'react'

export const getSession = cache(async () => {
  const supabase = await createClient()
  
  const {
    data: { session },
  } = await supabase.auth.getSession()
  
  return session
})

export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  
  const {
    data: { user },
  } = await supabase.auth.getUser()
  
  return user
})

export const getUserProfile = cache(async () => {
  const user = await getCurrentUser()
  
  if (!user) return null
  
  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single() as any
  
  return profile
})

export const getUserRole = cache(async () => {
  const profile = await getUserProfile()
  return profile?.role || null
})

export const isSuperAdmin = cache(async () => {
  const profile = await getUserProfile()
  return profile?.role === 'super_admin' && profile?.is_active
})

export const isAdmin = cache(async () => {
  const profile = await getUserProfile()
  return profile?.role === 'admin' && profile?.is_active
})

export const isStudent = cache(async () => {
  const profile = await getUserProfile()
  return profile?.role === 'student' && profile?.is_active
})
