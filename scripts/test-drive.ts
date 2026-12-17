/**
 * Test Google Drive Service Account connection
 * Run: npx ts-node scripts/test-drive.ts
 */

import { google } from 'googleapis'

const serviceAccountEmail = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL!
const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, '\n')
const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID!

if (!serviceAccountEmail || !privateKey || !folderId) {
  console.error('❌ Missing environment variables')
  console.error('   Need: GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL, GOOGLE_DRIVE_PRIVATE_KEY, GOOGLE_DRIVE_FOLDER_ID')
  process.exit(1)
}

console.log('🔍 Testing Google Drive connection...')
console.log(`   Service Account: ${serviceAccountEmail}`)
console.log(`   Folder ID: ${folderId}`)
console.log('')

const auth = new google.auth.JWT({
  email: serviceAccountEmail,
  key: privateKey,
  scopes: ['https://www.googleapis.com/auth/drive.file'],
})

const drive = google.drive({ version: 'v3', auth })

async function testConnection() {
  try {
    // Test 1: Get folder metadata
    console.log('Test 1: Getting folder metadata...')
    const folder = await drive.files.get({
      fileId: folderId,
      fields: 'id,name,mimeType,owners,permissions',
      supportsAllDrives: true,
    })
    
    console.log('✅ Folder found!')
    console.log(`   Name: ${folder.data.name}`)
    console.log(`   Type: ${folder.data.mimeType}`)
    console.log(`   Owners: ${folder.data.owners?.map(o => o.emailAddress).join(', ') || 'None'}`)
    console.log(`   Permissions: ${folder.data.permissions?.length || 0}`)
    console.log('')

    // Test 2: List files in folder
    console.log('Test 2: Listing files in folder...')
    const files = await drive.files.list({
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'files(id,name,mimeType,size)',
      pageSize: 5,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    })

    console.log(`✅ Found ${files.data.files?.length || 0} files`)
    if (files.data.files && files.data.files.length > 0) {
      files.data.files.forEach((file, i) => {
        console.log(`   ${i + 1}. ${file.name} (${file.mimeType})`)
      })
    }
    console.log('')

    // Test 3: Check service account permissions
    console.log('Test 3: Checking permissions...')
    const permissions = await drive.permissions.list({
      fileId: folderId,
      fields: 'permissions(emailAddress,role,type)',
      supportsAllDrives: true,
    })

    console.log('Permissions on folder:')
    permissions.data.permissions?.forEach(p => {
      console.log(`   - ${p.emailAddress || p.type}: ${p.role}`)
    })

    // Check if service account has access
    const hasAccess = permissions.data.permissions?.some(
      p => p.emailAddress === serviceAccountEmail && p.role === 'writer'
    )

    if (hasAccess) {
      console.log('')
      console.log('✅ Service account has write access!')
    } else {
      console.log('')
      console.log('❌ Service account does NOT have write access!')
      console.log('   Please share the folder with the service account email')
      console.log(`   Email: ${serviceAccountEmail}`)
      console.log('   Permission: Editor (Writer)')
    }

  } catch (error: any) {
    console.error('❌ Error:', error.message)
    
    if (error.message.includes('File not found')) {
      console.log('')
      console.log('🔧 Troubleshooting:')
      console.log('   1. Verify the folder ID is correct')
      console.log('   2. Check if the folder is in "My Drive" or "Shared Drive"')
      console.log('   3. Make sure the folder is shared with the service account')
      console.log('   4. Try sharing with "Anyone with the link" temporarily to test')
    }
  }
}

testConnection()
