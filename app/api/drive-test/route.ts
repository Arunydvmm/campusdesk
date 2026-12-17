import { NextResponse } from 'next/server'
import { getUserProfile } from '@/lib/auth/session'
import { google } from 'googleapis'

// POST — detailed Drive connection test
export async function POST() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const serviceAccountEmail = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL
    const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID

    if (!serviceAccountEmail || !privateKey || !folderId) {
      return NextResponse.json({ error: 'Missing credentials' }, { status: 400 })
    }

    const results: any = {
      serviceAccountEmail,
      folderId,
      tests: {}
    }

    try {
      const auth = new google.auth.JWT({
        email: serviceAccountEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/drive'],
      })

      const drive = google.drive({ version: 'v3', auth })

      // Test 1: Get service account info
      try {
        const about = await drive.about.get({ fields: 'user' })
        results.tests.serviceAccount = {
          success: true,
          email: about.data.user?.emailAddress,
          name: about.data.user?.displayName
        }
      } catch (e: any) {
        results.tests.serviceAccount = { success: false, error: e.message }
      }

      // Test 2: Try to get folder
      try {
        const folder = await drive.files.get({
          fileId: folderId,
          fields: 'id,name,mimeType,parents',
          supportsAllDrives: true,
        })
        results.tests.folderGet = {
          success: true,
          name: folder.data.name,
          type: folder.data.mimeType,
          parents: folder.data.parents
        }
      } catch (e: any) {
        results.tests.folderGet = { 
          success: false, 
          error: e.message,
          code: e.code,
          status: e.status
        }
      }

      // Test 3: Try to list files in folder
      try {
        const files = await drive.files.list({
          q: `'${folderId}' in parents and trashed=false`,
          fields: 'files(id,name,mimeType,size)',
          pageSize: 10,
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
        })
        results.tests.fileList = {
          success: true,
          count: files.data.files?.length || 0,
          files: files.data.files?.slice(0, 5).map(f => ({
            id: f.id,
            name: f.name,
            type: f.mimeType
          }))
        }
      } catch (e: any) {
        results.tests.fileList = { 
          success: false, 
          error: e.message,
          code: e.code
        }
      }

      // Test 4: Check folder permissions
      try {
        const perms = await drive.permissions.list({
          fileId: folderId,
          fields: 'permissions(emailAddress,role,type)',
          supportsAllDrives: true,
        })
        results.tests.permissions = {
          success: true,
          permissions: perms.data.permissions?.map(p => ({
            email: p.emailAddress,
            role: p.role,
            type: p.type
          }))
        }
      } catch (e: any) {
        results.tests.permissions = { success: false, error: e.message }
      }

      // Test 5: Try to create a test file
      try {
        const testFile = await drive.files.create({
          requestBody: {
            name: 'test-connection.txt',
            parents: [folderId],
          },
          media: {
            mimeType: 'text/plain',
            body: 'Test file created by CampusDeskAKTU',
          },
          supportsAllDrives: true,
        })
        
        // Clean up test file
        await drive.files.delete({
          fileId: testFile.data.id!,
          supportsAllDrives: true,
        })
        
        results.tests.writeTest = {
          success: true,
          message: 'Successfully created and deleted test file'
        }
      } catch (e: any) {
        results.tests.writeTest = { 
          success: false, 
          error: e.message,
          code: e.code
        }
      }

    } catch (authError: any) {
      results.authenticationError = {
        error: authError.message,
        code: authError.code
      }
    }

    return NextResponse.json(results)

  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
