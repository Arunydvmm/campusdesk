import * as webpush from 'web-push'
import { createServiceClient } from '@/lib/supabase/server'

const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || ''
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || ''
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:campusdeskaktu@gmail.com'

let configured = false
export function isPushConfigured() {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) return false
  if (!configured) {
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)
    configured = true
  }
  return true
}

export { VAPID_PUBLIC }

interface PushPayload {
  title: string
  body?: string
  url?: string
  tag?: string
}

/** Send a web push to every stored subscription. Prunes dead endpoints. */
export async function sendPushToAll(payload: PushPayload): Promise<{ sent: number; failed: number }> {
  if (!isPushConfigured()) return { sent: 0, failed: 0 }

  const service: any = createServiceClient()
  const { data: subs } = await service
    .from('push_subscriptions')
    .select('id, endpoint, keys') as any

  if (!subs?.length) return { sent: 0, failed: 0 }

  const body = JSON.stringify({
    title: payload.title,
    body: (payload.body || '').slice(0, 200),
    url: payload.url || '/',
    tag: payload.tag || 'campusdesk',
  })

  let sent = 0, failed = 0
  const dead: string[] = []

  await Promise.all(subs.map(async (sub: any) => {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: sub.keys },
        body,
        { TTL: 60 * 60 * 24 }
      )
      sent++
    } catch (e: any) {
      failed++
      const status = e?.statusCode
      if (status === 404 || status === 410) dead.push(sub.endpoint)
    }
  }))

  // Remove subscriptions whose endpoints are gone
  if (dead.length) {
    await service.from('push_subscriptions').delete().in('endpoint', dead) as any
  }

  return { sent, failed }
}

/** Notify all subscribers about a newly published notice. */
export async function notifyNewNotice(notice: { title: string; slug: string; excerpt?: string | null; category?: string }) {
  const catEmoji: Record<string, string> = {
    notice: '📢', exam: '🗓️', results: '🏆', scholarship: '🎓',
  }
  return sendPushToAll({
    title: `${catEmoji[notice.category || 'notice'] || '📢'} ${notice.title}`,
    body: notice.excerpt || 'New update on CampusDeskAKTU — tap to read',
    url: `/notices/${notice.slug}`,
    tag: `notice-${notice.slug}`,
  })
}
