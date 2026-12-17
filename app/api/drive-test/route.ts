import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { google } from 'googleapis'

// GET — diagnostic info about Google Drive configuration
export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const serviceAccountEmail = process.env.GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL
    const privateKey = process.env.GOOGLE_DRIVE_PRIVATE_KEY?.replace(/\\n/g, '\n')
    const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID

    const diagnostics: any = {
      config: {
        hasServiceAccountEmail: !!serviceAccountEmail,
        hasPrivateKey: !!privateKey,
        hasFolderId: !!folderId,
        serviceAccountEmail: serviceAccountEmail || 'NOT SET',
        folderId: folderId || 'NOT SET',
        privateKeyLength: privateKey?.length || 0,
        privateKeyStartsWith: privateKey?.substring(0, 30) || 'N/A',
      },
      tests: {}
    }

    if (!serviceAccountEmail || !privateKey || !folderId) {
      diagnostics.error = 'Missing required environment variables'
      return NextResponse.json(diagnostics)
    }

    // Test 1: Check if we can authenticate
    try {
      const auth = new google.auth.JWT({
        email: serviceAccountEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/drive'],
      })

      const drive = google.drive({ version: 'v3', auth })

      // Test 2: Try to get folder metadata
      try {
        const folder = await drive.files.get({
          fileId: folderId,
          fields: 'id,name,mimeType,owners,permissions',
          supportsAllDrives: true,
        })
        
        diagnostics.tests.folderAccess = {
          success: true,
          name: folder.data.name,
          mimeType: folder.data.mimeType,
          owners: folder.data.owners?.map(o => o.emailAddress),
          permissions: folder.data.permissions?.map(p => ({
            email: p.emailAddress,
            role: p.role,
            type: p.type
          }))
        }
      } catch (folderError: any) {
        diagnostics.tests.folderAccess = {
          success: false,
          error: folderError.message,
          code: folderError.code,
          status: folderError.status
        }
      }

      // Test 3: Try to list files
      try {
        const files = await drive.files.list({
          q: `'${folderId}' in parents and trashed=false`,
          fields: 'files(id,name,mimeType)',
          pageSize: 5,
          supportsAllDrives: true,
          includeItemsFromAllDrives: true,
        })
        
        diagnostics.tests.fileList = {
          success: true,
          fileCount: files.data.files?.length || 0,
          files: files.data.files?.slice(0, 3).map(f => ({
            id: f.id,
            name: f.name,
            type: f.mimeType
          }))
        }
      } catch (listError: any) {
        diagnostics.tests.fileList = {
          success: false,
          error: listError.message,
          code: listError.code
        }
      }

      // Test 4: Check service account info
      try {
        const about = await drive.about.get({
          fields: 'user(emailAddress,displayName)',
        })
        
        diagnostics.tests.serviceAccount = {
          success: true,
          email: about.data.user?.emailAddress,
          name: about.data.user?.displayName
        }
      } catch (aboutError: any) {
        diagnostics.tests.serviceAccount = {
          success: false,
          error: aboutError.message
        }
      }

    } catch (authError: any) {
      diagnostics.tests.authentication = {
        success: false,
        error: authError.message,
        code: authError.code
      }
    }

    return NextResponse.json(diagnostics)

  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
