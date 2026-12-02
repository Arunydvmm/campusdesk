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

// Get OAuth2 client based on environment configuration
function getAuthClient() {
  if (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    // Service Account authentication (recommended for production)
    return new google.auth.JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    })
  } else {
    // OAuth2 authentication (for development)
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_DRIVE_CLIENT_ID,
      process.env.GOOGLE_DRIVE_CLIENT_SECRET,
      process.env.NEXT_PUBLIC_APP_URL + '/api/auth/callback/google'
    )

    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_DRIVE_REFRESH_TOKEN,
    })

    return oauth2Client
  }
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
 * Example: CampusDesk/Resources/BCA/Semester 1/Mathematics/Notes
 */
export async function createAcademicFolderStructure(params: {
  courseName: string
  semesterName?: string
  subjectName?: string
  resourceTypeName?: string
}): Promise<string> {
  const rootFolderId = process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID

  if (!rootFolderId) {
    throw new Error('GOOGLE_DRIVE_ROOT_FOLDER_ID is not set')
  }

  try {
    // Create Resources folder if needed
    const resourcesFolderId = await getOrCreateFolder('Resources', rootFolderId)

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
      requestBody: fileMetadata,
      media: media,
      fields: 'id, webViewLink, webContentLink',
    })

    const fileId = response.data.id!
    const fileUrl = response.data.webViewLink || response.data.webContentLink || ''

    // Make file accessible
    await drive.permissions.create({
      auth,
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
    const baseFolderId = await getOrCreateFolder(basePath, process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID)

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
