'use server'

import { createClient, createServiceClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import type { SignInInput, SignUpInput } from '@/lib/validations/auth'
import { sendWelcomeEmail } from '@/lib/email'

async function logLogin(entry: { userId?: string | null; email: string; role?: string | null; success: boolean }) {
  try {
    const h = await headers()
    const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null
    const ua = h.get('user-agent') || null
    const service = createServiceClient()
    await service.from('login_history').insert({
      user_id: entry.userId || null,
      email: entry.email,
      role: entry.role || null,
      success: entry.success,
      ip_address: ip,
      user_agent: ua,
    } as any)
  } catch {}
}

export async  function signIn(data: SignInInput) {
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  })

  if (error) {
    await logLogin({ email: data.email, success: false })
    return { error: error.message }
  }

  // Get user profile to determine redirect
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = (await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()) as any

    if (profile) {
      await logLogin({ userId: user.id, email: data.email, role: profile.role, success: true })
      revalidatePath('/', 'layout')
      
      if (profile.role === 'super_admin') {
        redirect('/superadmin')
      } else if (profile.role === 'admin') {
        redirect('/admin')
      } else {
        redirect('/student')
      }
    }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signUp(data: SignUpInput) {
  const supabase = await createClient()

  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        full_name: data.fullName,
      },
    },
  })

  if (error) {
    return { error: error.message }
  }

  // Create profile with the service client — the anon/session client is
  // unauthenticated at this point (email confirmation pending) and RLS
  // has no INSERT policy for profiles, so a session-client insert fails.
  if (authData.user) {
    const service = createServiceClient()
    const { error: profileError } = await service.from('profiles').upsert({
      id: authData.user.id,
      email: data.email,
      full_name: data.fullName,
      role: 'student', // Default role
      is_active: true,
    }, { onConflict: 'id' }) as any

    if (profileError) {
      return { error: 'Failed to create profile' }
    }

    // Welcome email — non-blocking; send() never throws
    await sendWelcomeEmail(data.email, data.fullName).catch(() => {})
  }

  return { success: true, message: 'Account created successfully. Please check your email to verify your account.' }
}

export async function signOut() {
  const supabase = await createClient()
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const service = createServiceClient()
      const { data: last } = await service
        .from('login_history')
        .select('id')
        .eq('user_id', user.id)
        .is('logged_out_at', null)
        .order('logged_in_at', { ascending: false })
        .limit(1) as any
      if (last?.[0]?.id) {
        await service.from('login_history').update({ logged_out_at: new Date().toISOString() }).eq('id', last[0].id) as any
      }
    }
  } catch {}
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/sign-in')
}

export async function resetPassword(email: string) {
  const supabase = await createClient()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true, message: 'Password reset email sent. Please check your inbox.' }
}

export async function updatePassword(password: string) {
  const supabase = await createClient()

  const { error } = await supabase.auth.updateUser({
    password,
  })

  if (error) {
    return { error: error.message }
  }

  return { success: true, message: 'Password updated successfully.' }
}
