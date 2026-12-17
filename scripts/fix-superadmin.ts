/**
 * Fix superadmin login - creates/updates the superadmin user
 * Run: npx ts-node scripts/fix-superadmin.ts
 */

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const email = 'campusdeskaktu@gmail.com'
const password = 'SuperAdmin@123456' // Change this to your desired password
const name = 'Super Administrator'

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials')
  console.error('   Make sure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function fixSuperAdmin() {
  console.log('🔧 Fixing superadmin login...')
  console.log(`   Email: ${email}`)
  console.log(`   Password: ${password}`)
  console.log('')

  // Step 1: Check if profile exists
  console.log('Step 1: Checking profile...')
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, email, role')
    .eq('email', email)
    .single()

  if (profileError && profileError.code !== 'PGRST116') {
    console.error('❌ Error checking profile:', profileError.message)
    process.exit(1)
  }

  let userId: string

  if (profile) {
    console.log('✓ Profile exists:', profile.id)
    userId = profile.id

    // Update profile role if needed
    if (profile.role !== 'super_admin') {
      console.log('   Updating role to super_admin...')
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: 'super_admin', is_active: true, updated_at: new Date().toISOString() })
        .eq('id', userId)

      if (updateError) {
        console.error('❌ Error updating profile:', updateError.message)
        process.exit(1)
      }
      console.log('✓ Role updated to super_admin')
    }
  } else {
    console.log('   Profile not found, creating user...')

    // Step 2: Create or get auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: name }
    })

    if (authError) {
      // If user already exists, try to update password
      if (authError.message.includes('already registered')) {
        console.log('   User exists, updating password...')
        const { data: users } = await supabase.auth.admin.listUsers()
        const existingUser = users?.users?.find(u => u.email === email)
        
        if (existingUser) {
          const { error: updateError } = await supabase.auth.admin.updateUserById(
            existingUser.id,
            { password, email_confirm: true }
          )
          
          if (updateError) {
            console.error('❌ Error updating password:', updateError.message)
            process.exit(1)
          }
          userId = existingUser.id
          console.log('✓ Password updated')
        } else {
          console.error('❌ User exists but not found in auth.users')
          process.exit(1)
        }
      } else {
        console.error('❌ Error creating user:', authError.message)
        process.exit(1)
      }
    } else {
      userId = authData.user!.id
      console.log('✓ User created:', userId)
    }

    // Step 3: Create profile
    console.log('   Creating profile...')
    const { error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: userId,
        email,
        full_name: name,
        role: 'super_admin',
        is_active: true
      })

    if (insertError) {
      console.error('❌ Error creating profile:', insertError.message)
      process.exit(1)
    }
    console.log('✓ Profile created')
  }

  console.log('')
  console.log('✅ Superadmin is ready!')
  console.log(`   Email: ${email}`)
  console.log(`   Password: ${password}`)
  console.log(`   Login at: /superadmin`)
  console.log('')
  console.log('🔒 You can now sign in at /superadmin-login or /sign-in')
}

fixSuperAdmin()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Unexpected error:', error)
    process.exit(1)
  })
