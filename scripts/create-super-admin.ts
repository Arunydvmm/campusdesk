/**
 * Script to create super admin user from environment variables
 * Run this after deployment to automatically create the super admin account
 */

import { createClient } from '@supabase/supabase-js'

async function createSuperAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD
  const superAdminName = process.env.SUPER_ADMIN_NAME || 'Super Administrator'

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing Supabase credentials')
    process.exit(1)
  }

  if (!superAdminEmail || !superAdminPassword) {
    console.log('⚠️  No super admin credentials provided in environment variables')
    console.log('   Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD to auto-create super admin')
    process.exit(0)
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })

  console.log('🔧 Creating super admin user...')

  // Check if user already exists
  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id, email, role')
    .eq('email', superAdminEmail)
    .single()

  if (existingProfile) {
    console.log('✓ User already exists:', existingProfile.email)
    
    // Update to super_admin if not already
    if (existingProfile.role !== 'super_admin') {
      const { error } = await supabase
        .from('profiles')
        .update({ role: 'super_admin', is_active: true })
        .eq('id', existingProfile.id)

      if (error) {
        console.error('❌ Error updating role:', error.message)
        process.exit(1)
      }
      console.log('✓ Updated role to super_admin')
    }

    console.log('✅ Super admin is ready!')
    console.log(`   Email: ${superAdminEmail}`)
    console.log(`   Login at: /superadmin`)
    return
  }

  // Create new user
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: superAdminEmail,
    password: superAdminPassword,
    email_confirm: true, // Auto-confirm email
    user_metadata: {
      full_name: superAdminName
    }
  })

  if (authError) {
    console.error('❌ Error creating user:', authError.message)
    process.exit(1)
  }

  if (!authData.user) {
    console.error('❌ User creation failed')
    process.exit(1)
  }

  console.log('✓ User created:', authData.user.email)

  // Create profile with super_admin role
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: authData.user.id,
      email: superAdminEmail,
      full_name: superAdminName,
      role: 'super_admin',
      is_active: true
    })

  if (profileError) {
    console.error('❌ Error creating profile:', profileError.message)
    process.exit(1)
  }

  console.log('✓ Profile created with super_admin role')
  console.log('')
  console.log('✅ Super admin created successfully!')
  console.log(`   Email: ${superAdminEmail}`)
  console.log(`   Password: ${superAdminPassword}`)
  console.log(`   Login at: /superadmin`)
  console.log('')
  console.log('🔒 Remember to keep your credentials secure!')
}

createSuperAdmin()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Unexpected error:', error)
    process.exit(1)
  })
