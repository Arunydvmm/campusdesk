/**
 * Google Drive Service
 * 
 * This service handles all interactions with Google Drive API for file storage.
 * It supports both OAuth2 and Service Account authentication.
 * 
 * Features:
 * - Automatic folder creation
 * - File upload with progress
 * - File download
 * - File deletion
 * - Sharing permissions
 * - Error handling and retries
 */

import { google } from 'googleapis'

const drive = google.drive('v3')

/**
 * Read a Google env var, accepting both naming conventions:
 * GOOGLE_<NAME> (canonical, see .env.example) or GOOGLE_DRIVE_<NAME>.
 */
function genv(name: string): string | undefined {
  return process.env[`GOOGLE_${name}`] ?? process.env[`GOOGLE_DRIVE_${name}`]
}

/** True when Drive credentials are configured (service account OR OAuth refresh token). */
export function isDriveConfigured(): boolean {
  const hasSA = !!(genv('SERVICE_ACCOUNT_EMAIL') && genv('PRIVATE_KEY'))
  const hasOAuth = !!(genv('CLIENT_ID') && genv('CLIENT_SECRET') && genv('REFRESH_TOKEN'))
  return (hasSA || hasOAuth) && !!genv('FOLDER_ID')
}

// Get auth client based on environment configuration
function getAuthClient() {
  if (genv('SERVICE_ACCOUNT_EMAIL') && genv('PRIVATE_KEY')) {
    // Service Account authentication (recommended for production)
    return new google.auth.JWT({
      email: genv('SERVICE_ACCOUNT_EMAIL')!,
      key: genv('PRIVATE_KEY')!.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/drive'], // Broader scope for better access
    })
  }

  // OAuth2 refresh-token authentication
  const oauth2Client = new google.auth.OAuth2(
    genv('CLIENT_ID'),
    genv('CLIENT_SECRET'),
  )
  oauth2Client.setCredentials({
    refresh_token: genv('REFRESH_TOKEN'),
  })
  return oauth2Client
}

/**
 * Create a folder in Google Drive
 */
export async function createFolder(
  folderName: string,
  parentFolderId?: string
): Promise<string> {
  const auth = getAuthClient()

  try {
    const fileMetadata: any = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }

    if (parentFolderId) {
      fileMetadata.parents = [parentFolderId]
    }

    const response = await drive.files.create({
      auth,
      supportsAllDrives: true,
      requestBody: fileMetadata,
      fields: 'id',
    })

    return response.data.id!
  } catch (error: any) {
    console.error('Error creating folder:', error)
    throw new Error(`Failed to create folder: ${error.message}`)
  }
}

/**
 * Check if a folder exists
 */
export async function folderExists(
  folderName: string,
  parentFolderId?: string
): Promise<string | null> {
  const auth = getAuthClient()

  try {
    let query = `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
    
    if (parentFolderId) {
      query += ` and '${parentFolderId}' in parents`
    }

    const response = await drive.files.list({
      auth,
      supportsAllDrives: true,
      q: query,
      fields: 'files(id, name)',
      spaces: 'drive',
    })

    return response.data.files && response.data.files.length > 0
      ? response.data.files[0].id!
      : null
  } catch (error: any) {
    console.error('Error checking folder existence:', error)
    return null
  }
}

/**
 * Get or create a folder
 */
export async function getOrCreateFolder(
  folderName: string,
  parentFolderId?: string
): Promise<string> {
  const existingFolderId = await folderExists(folderName, parentFolderId)
  
  if (existingFolderId) {
    return existingFolderId
  }

  return await createFolder(folderName, parentFolderId)
}

/**
 * Create folder hierarchy based on academic structure
 * 
 * Example: CampusDeskAKTU/Resources/BCA/Semester 1/Mathematics/Notes
 */
export async function createAcademicFolderStructure(params: {
  courseName: string
  semesterName?: string
  subjectName?: string
  resourceTypeName?: string
}): Promise<string> {
  // Dedicated root folder if set; otherwise organize directly inside GOOGLE_DRIVE_FOLDER_ID
  const dedicatedRoot = genv('ROOT_FOLDER_ID')
  const baseId = dedicatedRoot || genv('FOLDER_ID')

  if (!baseId) {
    throw new Error('GOOGLE_DRIVE_ROOT_FOLDER_ID or GOOGLE_DRIVE_FOLDER_ID is not set')
  }

  try {
    // Create Resources grouping folder only under a dedicated root
    const resourcesFolderId = dedicatedRoot ? await getOrCreateFolder('Resources', baseId) : baseId

    // Create course folder
    const courseFolderId = await getOrCreateFolder(params.courseName, resourcesFolderId)

    // Create semester folder if provided
    let semesterFolderId = courseFolderId
    if (params.semesterName) {
      semesterFolderId = await getOrCreateFolder(params.semesterName, courseFolderId)
    }

    // Create subject folder if provided
    let subjectFolderId = semesterFolderId
    if (params.subjectName) {
      subjectFolderId = await getOrCreateFolder(params.subjectName, semesterFolderId)
    }

    // Create resource type folder if provided
    let resourceTypeFolderId = subjectFolderId
    if (params.resourceTypeName) {
      resourceTypeFolderId = await getOrCreateFolder(params.resourceTypeName, subjectFolderId)
    }

    return resourceTypeFolderId
  } catch (error: any) {
    console.error('Error creating academic folder structure:', error)
    throw new Error(`Failed to create folder structure: ${error.message}`)
  }
}

/**
 * Upload a file to Google Drive
 */
export async function uploadFile(params: {
  fileName: string
  fileBuffer: Buffer
  mimeType: string
  folderId: string
}): Promise<{ fileId: string; fileUrl: string }> {
  const auth = getAuthClient()

  try {
    const fileMetadata = {
      name: params.fileName,
      parents: [params.folderId],
    }

    const media = {
      mimeType: params.mimeType,
      body: require('stream').Readable.from(params.fileBuffer),
    }

    const response = await drive.files.create({
      auth,
      supportsAllDrives: true,
      requestBody: fileMetadata,
      media: media,
      fields: 'id, webViewLink, webContentLink',
    })

    const fileId = response.data.id!
    const fileUrl = response.data.webViewLink || response.data.webContentLink || ''

    // Make file accessible
    await drive.permissions.create({
      auth,
      supportsAllDrives: true,
      fileId: fileId,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    })

    return { fileId, fileUrl }
  } catch (error: any) {
    console.error('Error uploading file:', error)
    throw new Error(`Failed to upload file: ${error.message}`)
  }
}

/**
 * Delete a file from Google Drive
 */
export async function deleteFile(fileId: string): Promise<void> {
  const auth = getAuthClient()

  try {
    await drive.files.delete({
      auth,
      supportsAllDrives: true,
      fileId: fileId,
    })
  } catch (error: any) {
    console.error('Error deleting file:', error)
    throw new Error(`Failed to delete file: ${error.message}`)
  }
}

/**
 * Get file metadata
 */
export async function getFileMetadata(fileId: string) {
  const auth = getAuthClient()

  try {
    const response = await drive.files.get({
      auth,
      supportsAllDrives: true,
      fileId: fileId,
      fields: 'id, name, mimeType, size, createdTime, modifiedTime, webViewLink, webContentLink',
    })

    return response.data
  } catch (error: any) {
    console.error('Error getting file metadata:', error)
    throw new Error(`Failed to get file metadata: ${error.message}`)
  }
}

/**
 * Update file permissions
 */
export async function updateFilePermissions(
  fileId: string,
  permissions: { role: 'reader' | 'writer' | 'commenter'; type: 'user' | 'group' | 'domain' | 'anyone'; emailAddress?: string }
): Promise<void> {
  const auth = getAuthClient()

  try {
    await drive.permissions.create({
      auth,
      supportsAllDrives: true,
      fileId: fileId,
      requestBody: permissions,
    })
  } catch (error: any) {
    console.error('Error updating file permissions:', error)
    throw new Error(`Failed to update file permissions: ${error.message}`)
  }
}

/**
 * Get download URL for a file
 */
export async function getDownloadUrl(fileId: string): Promise<string> {
  const auth = getAuthClient()

  try {
    const response = await drive.files.get({
      auth,
      supportsAllDrives: true,
      fileId: fileId,
      fields: 'webContentLink',
    })

    return response.data.webContentLink || ''
  } catch (error: any) {
    console.error('Error getting download URL:', error)
    throw new Error(`Failed to get download URL: ${error.message}`)
  }
}

/**
 * List files in a folder
 */
export async function listFiles(
  folderId: string,
  options?: {
    pageSize?: number
    pageToken?: string
    orderBy?: string
  }
) {
  const auth = getAuthClient()

  try {
    const response = await drive.files.list({
      auth,
      supportsAllDrives: true,
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'nextPageToken, files(id, name, mimeType, size, createdTime, modifiedTime)',
      pageSize: options?.pageSize || 100,
      pageToken: options?.pageToken,
      orderBy: options?.orderBy || 'name',
    })

    return {
      files: response.data.files || [],
      nextPageToken: response.data.nextPageToken,
    }
  } catch (error: any) {
    console.error('Error listing files:', error)
    throw new Error(`Failed to list files: ${error.message}`)
  }
}

/**
 * Search for files
 */
export async function searchFiles(query: string, folderId?: string) {
  const auth = getAuthClient()

  try {
    let searchQuery = `name contains '${query}' and trashed=false`
    
    if (folderId) {
      searchQuery += ` and '${folderId}' in parents`
    }

    const response = await drive.files.list({
      auth,
      supportsAllDrives: true,
      q: searchQuery,
      fields: 'files(id, name, mimeType, size, createdTime, modifiedTime, webViewLink)',
      pageSize: 20,
    })

    return response.data.files || []
  } catch (error: any) {
    console.error('Error searching files:', error)
    throw new Error(`Failed to search files: ${error.message}`)
  }
}

/**
 * Move file to a different folder
 */
export async function moveFile(fileId: string, newParentFolderId: string, oldParentFolderId?: string): Promise<void> {
  const auth = getAuthClient()

  try {
    const updateParams: any = {
      auth,
      supportsAllDrives: true,
      fileId: fileId,
      addParents: newParentFolderId,
      fields: 'id, parents',
    }

    if (oldParentFolderId) {
      updateParams.removeParents = oldParentFolderId
    }

    await drive.files.update(updateParams)
  } catch (error: any) {
    console.error('Error moving file:', error)
    throw new Error(`Failed to move file: ${error.message}`)
  }
}

/**
 * Get a file's current parent folders (id + name).
 */
export async function getFileParents(fileId: string): Promise<{ id: string; name: string }[]> {
  const auth = getAuthClient()
  const res = await drive.files.get({
    auth,
    supportsAllDrives: true,
    fileId,
    fields: 'parents, name, trashed',
  })
  const data = res.data as any
  if (data.trashed) throw new Error('File is in Drive trash')
  const parentIds: string[] = data.parents || []
  const parents = await Promise.all(
    parentIds.map(async (id) => {
      try {
        const p = await drive.files.get({ auth, fileId: id, fields: 'id, name', supportsAllDrives: true })
        return { id, name: (p.data as any).name || id }
      } catch {
        return { id, name: id }
      }
    })
  )
  return parents
}

/**
 * Move a file to a new parent, removing it from all listed old parents.
 */
export async function moveFileToParents(
  fileId: string,
  newParentFolderId: string,
  removeParentIds: string[]
): Promise<void> {
  const auth = getAuthClient()
  await drive.files.update({
    auth,
    supportsAllDrives: true,
    fileId,
    addParents: newParentFolderId,
    removeParents: removeParentIds.join(','),
    fields: 'id, parents',
  })
}

/**
 * Ensure a file is readable by anyone with the link (idempotent — ignores 409s).
 */
export async function ensureAnyoneCanRead(fileId: string): Promise<void> {
  const auth = getAuthClient()
  try {
    await drive.permissions.create({
      auth,
      supportsAllDrives: true,
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
    })
  } catch (e: any) {
    // 409 = permission already exists; anything else is non-fatal for migration
    if (e?.code !== 409 && !/already exists/i.test(e?.message || '')) {
      console.error('ensureAnyoneCanRead failed:', e?.message || e)
    }
  }
}

/**
 * Copy file
 */
export async function copyFile(fileId: string, newName: string, parentFolderId?: string): Promise<string> {
  const auth = getAuthClient()

  try {
    const requestBody: any = {
      name: newName,
    }

    if (parentFolderId) {
      requestBody.parents = [parentFolderId]
    }

    const response = await drive.files.copy({
      auth,
      supportsAllDrives: true,
      fileId: fileId,
      requestBody: requestBody,
      fields: 'id',
    })

    return response.data.id!
  } catch (error: any) {
    console.error('Error copying file:', error)
    throw new Error(`Failed to copy file: ${error.message}`)
  }
}

/**
 * Retry wrapper for Drive operations
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: any

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error: any) {
      lastError = error
      
      if (attempt < maxRetries) {
        // Exponential backoff
        const waitTime = delay * Math.pow(2, attempt - 1)
        console.log(`Attempt ${attempt} failed, retrying in ${waitTime}ms...`)
        await new Promise(resolve => setTimeout(resolve, waitTime))
      }
    }
  }

  throw lastError
}

/**
 * Upload a resource PDF to the configured Drive folder.
 * Returns a direct-download URL suitable for storing in resources.file_url.
 */
export async function uploadResourceFile(params: {
  fileName: string
  fileBuffer: Buffer
  folderId?: string
}): Promise<{ fileId: string; fileUrl: string }> {
  const folderId = params.folderId || genv('FOLDER_ID')
  if (!folderId) throw new Error('GOOGLE_DRIVE_FOLDER_ID is not set')

  const auth = getAuthClient()
  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')

  const response = await drive.files.create({
    auth,
    supportsAllDrives: true,
    requestBody: { name: safeName, parents: [folderId] },
    media: {
      mimeType: 'application/pdf',
      body: require('stream').Readable.from(params.fileBuffer),
    },
    fields: 'id',
  })

  const fileId = response.data.id!

  // Anyone with the link can read (students download without login)
  try {
    await drive.permissions.create({
      auth,
      supportsAllDrives: true,
      fileId,
      requestBody: { role: 'reader', type: 'anyone' },
    })
  } catch (e) {
    console.error('Drive permission grant failed (file still uploaded):', e)
  }

  return {
    fileId,
    fileUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
  }
}

/**
 * Diagnose which Drive env vars are present/missing/invalid.
 * Reports names only for values — never exposes secrets.
 */
export function diagnoseDriveEnv() {
  const candidates: Record<string, string[]> = {
    CLIENT_ID:             ['GOOGLE_CLIENT_ID', 'GOOGLE_DRIVE_CLIENT_ID'],
    CLIENT_SECRET:         ['GOOGLE_CLIENT_SECRET', 'GOOGLE_DRIVE_CLIENT_SECRET'],
    REFRESH_TOKEN:         ['GOOGLE_REFRESH_TOKEN', 'GOOGLE_DRIVE_REFRESH_TOKEN'],
    SERVICE_ACCOUNT_EMAIL: ['GOOGLE_SERVICE_ACCOUNT_EMAIL', 'GOOGLE_DRIVE_SERVICE_ACCOUNT_EMAIL'],
    PRIVATE_KEY:           ['GOOGLE_PRIVATE_KEY', 'GOOGLE_DRIVE_PRIVATE_KEY'],
    FOLDER_ID:             ['GOOGLE_DRIVE_FOLDER_ID', 'GOOGLE_FOLDER_ID'],
    ROOT_FOLDER_ID:        ['GOOGLE_DRIVE_ROOT_FOLDER_ID', 'GOOGLE_ROOT_FOLDER_ID'],
  }

  const looksPlaceholder = (v: string) =>
    /your_|xxx|placeholder|<.*>|^\s*$|^\.+$|change_?me|test[-_]?secret/i.test(v)

  const vars = Object.entries(candidates).map(([logical, names]) => {
    const found = names
      .map(n => ({ name: n, value: process.env[n] }))
      .filter(f => f.value !== undefined)

    const withValue = found.filter(f => f.value!.length > 0)
    const placeholder = withValue.find(f => looksPlaceholder(f.value!))

    let status: 'ok' | 'missing' | 'empty' | 'placeholder'
    if (withValue.length === 0) status = found.length > 0 ? 'empty' : 'missing'
    else if (placeholder) status = 'placeholder'
    else status = 'ok'

    return {
      variable: logical,
      acceptedNames: names,
      foundAs: found.map(f => f.name),
      hasValue: withValue.length > 0,
      valueLength: withValue[0]?.value?.length ?? 0,
      looksLikePlaceholder: !!placeholder,
      status,
    }
  })

  const authOk =
    (vars.find(v => v.variable === 'CLIENT_ID')!.status === 'ok' &&
     vars.find(v => v.variable === 'CLIENT_SECRET')!.status === 'ok' &&
     vars.find(v => v.variable === 'REFRESH_TOKEN')!.status === 'ok') ||
    (vars.find(v => v.variable === 'SERVICE_ACCOUNT_EMAIL')!.status === 'ok' &&
     vars.find(v => v.variable === 'PRIVATE_KEY')!.status === 'ok')

  const folderOk = vars.find(v => v.variable === 'FOLDER_ID')!.status === 'ok'

  const problems: string[] = []
  if (!authOk) problems.push('No complete auth credential set (need CLIENT_ID+CLIENT_SECRET+REFRESH_TOKEN, or SERVICE_ACCOUNT_EMAIL+PRIVATE_KEY)')
  if (!folderOk) problems.push('GOOGLE_DRIVE_FOLDER_ID is missing or invalid')
  const badOnes = vars.filter(v => v.status !== 'ok' && v.status !== 'missing' && (v.variable === 'FOLDER_ID' || authOk || v.variable.includes('CLIENT') || v.variable.includes('REFRESH') || v.variable.includes('SERVICE') || v.variable.includes('PRIVATE')))
  for (const b of badOnes) {
    if (b.status === 'empty') problems.push(`${b.acceptedNames.join(' or ')} exists but is EMPTY`)
    if (b.status === 'placeholder') problems.push(`${b.foundAs[0]} looks like a placeholder value, not a real credential`)
  }

  return {
    configured: authOk && folderOk,
    authOk,
    folderOk,
    vars,
    problems,
  }
}

/**
 * Test the configured Drive connection end-to-end.
 * Verifies credentials authenticate and the target folder is accessible.
 */
export async function testDriveConnection(): Promise<{
  ok: boolean
  authType: 'oauth' | 'service_account' | 'none'
  folderId: string | null
  folderName?: string
  account?: string
  quota?: { usage?: string; limit?: string }
  missingVars: string[]
  error?: string
}> {
  const clientId = genv('CLIENT_ID')
  const clientSecret = genv('CLIENT_SECRET')
  const refreshToken = genv('REFRESH_TOKEN')
  const saEmail = genv('SERVICE_ACCOUNT_EMAIL')
  const saKey = genv('PRIVATE_KEY')
  const folderId = genv('FOLDER_ID') || null

  const authType = (saEmail && saKey) ? 'service_account' : (clientId && clientSecret && refreshToken) ? 'oauth' : 'none'

  const missingVars: string[] = []
  if (authType === 'none') {
    missingVars.push('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN')
  }
  if (!folderId) missingVars.push('GOOGLE_DRIVE_FOLDER_ID')

  if (authType === 'none' || missingVars.length > 0) {
    return { ok: false, authType, folderId, missingVars, error: 'Google Drive is not fully configured' }
  }

  try {
    const auth = getAuthClient()

    // 1) Verify credentials authenticate against the Drive API
    const about = await drive.about.get({ auth, fields: 'user, storageQuota' } as any)
    const aboutData = about.data as any
    const account = aboutData.user?.emailAddress || aboutData.user?.displayName
    const quota = aboutData.storageQuota
      ? { usage: aboutData.storageQuota.usage, limit: aboutData.storageQuota.limit }
      : undefined

    // 2) Verify the target folder exists and is accessible
    try {
      const folder = await drive.files.get({ auth, fileId: folderId!, fields: 'id, name, mimeType', supportsAllDrives: true } as any)
      const data = folder.data as any
      if (data.mimeType !== 'application/vnd.google-apps.folder') {
        return { ok: false, authType, folderId, account, missingVars: [], error: 'GOOGLE_DRIVE_FOLDER_ID points to a file, not a folder' }
      }
      return { ok: true, authType, folderId, folderName: data.name, account, quota, missingVars: [] }
    } catch (e: any) {
      return { ok: false, authType, folderId, account, missingVars: [], error: `Cannot access folder "${folderId}": ${e.message}` }
    }
  } catch (e: any) {
    return { ok: false, authType, folderId, missingVars: [], error: `Authentication failed: ${e.message}` }
  }
}

/** Extract a Drive file ID from a stored file_url, or null if not a Drive URL. */
export function extractDriveFileId(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null
  const m = fileUrl.match(/drive\.google\.com\/uc\?[^ ]*id=([a-zA-Z0-9_-]+)/) ||
            fileUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/)
  return m ? m[1] : null
}

/**
 * Example usage for resource upload workflow
 */
export async function uploadResourceToDrive(params: {
  file: Buffer
  fileName: string
  courseName: string
  semesterName?: string
  subjectName?: string
  resourceTypeName?: string
  isPublished: boolean
}): Promise<{ fileId: string; fileUrl: string; folderId: string }> {
  try {
    // Create folder structure
    const basePath = params.isPublished ? 'Published' : 'Staging'
    const baseFolderId = await getOrCreateFolder(basePath, genv('ROOT_FOLDER_ID') || genv('FOLDER_ID'))

    // Create academic folder structure under base path
    const targetFolderId = await withRetry(() =>
      createAcademicFolderStructure({
        courseName: params.courseName,
        semesterName: params.semesterName,
        subjectName: params.subjectName,
        resourceTypeName: params.resourceTypeName,
      })
    )

    // Upload file
    const uploadResult = await withRetry(() =>
      uploadFile({
        fileName: params.fileName,
        fileBuffer: params.file,
        mimeType: 'application/pdf',
        folderId: targetFolderId,
      })
    )

    return {
      ...uploadResult,
      folderId: targetFolderId,
    }
  } catch (error: any) {
    console.error('Error in uploadResourceToDrive:', error)
    throw error
  }
}
