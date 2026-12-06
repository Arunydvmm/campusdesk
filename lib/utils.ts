import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes"
  
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i]
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text
  return text.slice(0, length) + "..."
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

/** Where a resource file is stored. Prefers the explicit column, falls back to URL sniffing. */
export function storageBackend(storageBackend?: string | null, fileUrl?: string | null): 'drive' | 'supabase' | 'r2' | 'b2' | 'unknown' {
  if (storageBackend === 'drive' || storageBackend === 'supabase' || storageBackend === 'r2' || storageBackend === 'b2') return storageBackend
  if (fileUrl?.includes('drive.google.com')) return 'drive'
  if (fileUrl?.includes('.r2.dev/') || fileUrl?.includes('.r2.cloudflarestorage.com/')) return 'r2'
  if (fileUrl?.includes('backblazeb2.com/file/')) return 'b2'
  if (fileUrl?.includes('/storage/v1/object/public/resources/')) return 'supabase'
  return 'unknown'
}

/** Build an inline-previewable URL: Drive files use Google's embedded viewer,
 *  everything else is embedded raw (B2/R2/Supabase serve PDFs inline). */
export function getPreviewUrl(fileUrl?: string | null): string | null {
  if (!fileUrl || fileUrl.startsWith('pending-')) return null
  const drive = fileUrl.match(/drive\.google\.com\/(?:uc\?[^ ]*id=|file\/d\/)([a-zA-Z0-9_-]+)/)
  if (drive) return `https://drive.google.com/file/d/${drive[1]}/preview`
  return fileUrl
}

export function calculateCTR(impressions: number, clicks: number): number {
  if (impressions === 0) return 0
  return (clicks / impressions) * 100
}
