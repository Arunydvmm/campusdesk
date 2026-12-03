'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import type { SignInInput, SignUpInput } from '@/lib/validations/auth'

export async  function signIn(data: SignInInput) {
  const supabase = await createClient()

  const { error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  })

  if (error) {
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
      revalidatePath('/', 'layout')
      
      if (profile.role === 'super_admin') {
        redirect('/super-admin')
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

  // Create profile
  if (authData.user) {
    const { error: profileError } = (await supabase.from('profiles').insert({
      id: authData.user.id,
      email: data.email,
      full_name: data.fullName,
      role: 'student', // Default role
    })) as any

    if (profileError) {
      return { error: 'Failed to create profile' }
    }
  }

  return { success: true, message: 'Account created successfully. Please check your email to verify your account.' }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/sign-in')
}

export async function resetPassword(email: string) {
  const supabase = await createClient()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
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
