/**
 * Cloudflare R2 Service (S3-compatible object storage)
 *
 * R2 gives 10 GB free storage, zero egress fees, and API tokens that
 * never expire — a permanent "set once, forget it" file backend.
 *
 * Required env vars:
 *   R2_ACCOUNT_ID          – Cloudflare account ID
 *   R2_ACCESS_KEY_ID       – R2 API token access key
 *   R2_SECRET_ACCESS_KEY   – R2 API token secret
 *   R2_BUCKET_NAME         – bucket name (must have public access enabled)
 *   R2_PUBLIC_BASE_URL     – public base URL, e.g. https://pub-xxx.r2.dev
 *                            or https://files.yourdomain.com
 */

import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'

function env(name: string): string | undefined {
  return process.env[name]
}

/** True when all R2 env vars are configured. */
export function isR2Configured(): boolean {
  return !!(
    env('R2_ACCOUNT_ID') &&
    env('R2_ACCESS_KEY_ID') &&
    env('R2_SECRET_ACCESS_KEY') &&
    env('R2_BUCKET_NAME') &&
    env('R2_PUBLIC_BASE_URL')
  )
}

let client: S3Client | null = null

function getClient(): S3Client {
  if (!client) {
    client = new S3Client({
      region: 'auto',
      endpoint: `https://${env('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env('R2_ACCESS_KEY_ID')!,
        secretAccessKey: env('R2_SECRET_ACCESS_KEY')!,
      },
    })
  }
  return client
}

function sanitizeSegment(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_').slice(0, 60) || 'General'
}

/**
 * Upload a PDF to R2 under an organized key prefix:
 *   resources/<course>/<semester>/<subject>/<type>/<timestamp>_<title>.pdf
 * Missing academic segments collapse to 'General'.
 */
export async function uploadResourceToR2(params: {
  fileName: string
  fileBuffer: Buffer
  courseName?: string
  semesterName?: string
  subjectName?: string
  resourceTypeName?: string
}): Promise<{ fileId: string; fileUrl: string }> {
  if (!isR2Configured()) throw new Error('Cloudflare R2 is not configured')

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
    Bucket: env('R2_BUCKET_NAME'),
    Key: key,
    Body: params.fileBuffer,
    ContentType: 'application/pdf',
    CacheControl: 'public, max-age=31536000, immutable',
  }))

  const base = env('R2_PUBLIC_BASE_URL')!.replace(/\/$/, '')
  return { fileId: key, fileUrl: `${base}/${key}` }
}

/** Delete an object from R2 by key. */
export async function deleteFromR2(key: string): Promise<void> {
  if (!isR2Configured()) return
  await getClient().send(new DeleteObjectCommand({
    Bucket: env('R2_BUCKET_NAME'),
    Key: key,
  }))
}

/** Extract the object key from a public R2 file_url. */
export function extractR2Key(fileUrl: string | null | undefined): string | null {
  if (!fileUrl || !env('R2_PUBLIC_BASE_URL')) return null
  const base = env('R2_PUBLIC_BASE_URL')!.replace(/\/$/, '')
  if (!fileUrl.startsWith(base + '/')) return null
  return decodeURIComponent(fileUrl.slice(base.length + 1))
}
