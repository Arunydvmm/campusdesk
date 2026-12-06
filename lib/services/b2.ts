/**
 * Backblaze B2 Service (S3-compatible endpoint)
 *
 * B2 gives 10 GB free storage with no credit card required and
 * application keys that never expire — a permanent file backend.
 *
 * Required env vars:
 *   B2_KEY_ID             – applicationKeyID from Backblaze
 *   B2_APPLICATION_KEY    – applicationKey secret
 *   B2_BUCKET_NAME        – bucket name (should be Public for direct links)
 *   B2_ENDPOINT           – S3 endpoint, e.g. s3.us-west-004.backblazeb2.com
 *   B2_PUBLIC_BASE_URL    – public base URL, e.g.
 *                           https://f00x.backblazeb2.com/file/<bucket-name>
 */

import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

function env(name: string): string | undefined {
  return process.env[name]
}

/** True when all B2 env vars are configured. */
export function isB2Configured(): boolean {
  return !!(
    env('B2_KEY_ID') &&
    env('B2_APPLICATION_KEY') &&
    env('B2_BUCKET_NAME') &&
    env('B2_ENDPOINT') &&
    env('B2_PUBLIC_BASE_URL')
  )
}

let client: S3Client | null = null

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: 'us-west-004',
      endpoint: `https://${env('B2_ENDPOINT')}`,
      credentials: {
        accessKeyId: env('B2_KEY_ID')!,
        secretAccessKey: env('B2_APPLICATION_KEY')!,
      },
    })
  }
  return client
}

function sanitizeSegment(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 60) || 'General'
}

/**
 * Upload a PDF to B2 under an organized key prefix:
 *   resources/<course>/<semester>/<subject>/<type>/<timestamp>_<title>.pdf
 */
export async function uploadResourceToB2(params: {
  fileName: string
  fileBuffer: Buffer
  courseName?: string
  semesterName?: string
  subjectName?: string
  resourceTypeName?: string
}): Promise<{ fileId: string; fileUrl: string }> {
  if (!isB2Configured()) throw new Error('Backblaze B2 is not configured')

  const segments = [
    'resources',
    sanitizeSegment(params.courseName || 'General'),
    params.semesterName ? sanitizeSegment(params.semesterName) : null,
    params.subjectName ? sanitizeSegment(params.subjectName) : null,
    params.resourceTypeName ? sanitizeSegment(params.resourceTypeName) : null,
  ].filter(Boolean) as string[]

  const safeName = params.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
  const key = `${segments.join('/')}/${Date.now()}_${safeName}`

  await getClient().send(new PutObjectCommand({
    Bucket: env('B2_BUCKET_NAME'),
    Key: key,
    Body: params.fileBuffer,
    ContentType: 'application/pdf',
    CacheControl: 'public, max-age=31536000, immutable',
  }))

  const base = env('B2_PUBLIC_BASE_URL')!.replace(/\/$/, '')
  return { fileId: key, fileUrl: `${base}/${key}` }
}

/** Delete an object from B2 by key. */
export async function deleteFromB2(key: string): Promise<void> {
  if (!isB2Configured()) return
  await getClient().send(new DeleteObjectCommand({
    Bucket: env('B2_BUCKET_NAME'),
    Key: key,
  }))
}

/** Extract the object key from a public B2 file_url. */
export function extractB2Key(fileUrl: string | null | undefined): string | null {
  if (!fileUrl || !env('B2_PUBLIC_BASE_URL')) return null
  const base = env('B2_PUBLIC_BASE_URL')!.replace(/\/$/, '')
  if (!fileUrl.startsWith(base + '/')) return null
  return decodeURIComponent(fileUrl.slice(base.length + 1))
}
