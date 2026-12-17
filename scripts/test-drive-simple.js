// Simple test - run with: node scripts/test-drive-simple.js
const { google } = require('googleapis')

const serviceAccountEmail = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL
const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, '\n')
const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID

console.log('Testing with:')
console.log('  Email:', serviceAccountEmail)
console.log('  Folder ID:', folderId)
console.log('')

const auth = new google.auth.JWT({
  email: serviceAccountEmail,
  key: privateKey,
  scopes: ['https://www.googleapis.com/auth/drive'], // Try broader scope
})

const drive = google.drive({ version: 'v3', auth })

async function test() {
  try {
    console.log('1. Testing folder access...')
    const folder = await drive.files.get({
      fileId: folderId,
      fields: 'id,name,mimeType',
      supportsAllDrives: true,
    })
    console.log('✅ Folder accessible:', folder.data.name)
    
    console.log('')
    console.log('2. Testing file list...')
    const files = await drive.files.list({
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'files(id,name)',
      pageSize: 3,
      supportsAllDrives: true,
      includeItemsFromAllDrives: true,
    })
    console.log(`✅ Found ${files.data.files?.length || 0} files`)
    
    console.log('')
    console.log('3. Testing permissions...')
    const perms = await drive.permissions.list({
      fileId: folderId,
      fields: 'permissions(emailAddress,role)',
      supportsAllDrives: true,
    })
    console.log('Permissions:')
    perms.data.permissions?.forEach(p => {
      console.log(`  - ${p.emailAddress}: ${p.role}`)
    })
    
  } catch (error) {
    console.error('❌ Error:', error.message)
    if (error.message.includes('File not found')) {
      console.log('')
      console.log('🔧 The service account cannot see this folder.')
      console.log('   Please try:')
      console.log('   1. Share folder with "Anyone with the link can edit"')
      console.log('   2. Test again')
      console.log('   3. If it works, share specifically with service account')
    }
  }
}

test()
