export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth/session'
import { logActivity } from '@/lib/permissions'

const SECTION = { page_type: 'system', section_key: 'chatbot' }

export const DEFAULT_CHATBOT = {
  enabled: true,
  welcome_message: "Hi! I'm the CampusDeskAKTU assistant. Ask me anything about AKTU notes, PYQs, syllabus or study tips.",
  disabled_message: 'The AI assistant is currently unavailable. Please browse our study materials or check back later.',
  suggestions: ['Notes', 'Previous Year Questions', 'Syllabus', 'Solved Papers', 'Lab Manuals', 'Study Material'],
  system_prompt: '',
}

export async function readChatbotConfig(service: any) {
  const { data } = await service
    .from('cms_content')
    .select('content')
    .eq('page_type', SECTION.page_type)
    .eq('section_key', SECTION.section_key)
    .maybeSingle() as any
  try {
    const parsed = JSON.parse(data?.content || '{}')
    return {
      enabled: parsed.enabled !== false,
      welcome_message: typeof parsed.welcome_message === 'string' && parsed.welcome_message.trim()
        ? parsed.welcome_message.slice(0, 500) : DEFAULT_CHATBOT.welcome_message,
      disabled_message: typeof parsed.disabled_message === 'string' && parsed.disabled_message.trim()
        ? parsed.disabled_message.slice(0, 500) : DEFAULT_CHATBOT.disabled_message,
      suggestions: Array.isArray(parsed.suggestions)
        ? parsed.suggestions.filter((s: any) => typeof s === 'string' && s.trim()).slice(0, 6).map((s: string) => s.slice(0, 120))
        : DEFAULT_CHATBOT.suggestions,
      system_prompt: typeof parsed.system_prompt === 'string' ? parsed.system_prompt.slice(0, 4000) : '',
    }
  } catch {
    return { ...DEFAULT_CHATBOT }
  }
}

// GET /api/superadmin/chatbot — full config incl. system prompt (super_admin only)
export async function GET() {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const service: any = createServiceClient()
    return NextResponse.json(await readChatbotConfig(service))
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const profile = await getUserProfile() as any
    if (!profile || profile.role !== 'super_admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const enabled = body.enabled !== false
    const welcome_message = String(body.welcome_message || '').trim().slice(0, 500)
    const disabled_message = String(body.disabled_message || '').trim().slice(0, 500)
    const system_prompt = String(body.system_prompt || '').trim().slice(0, 4000)
    const suggestions = Array.isArray(body.suggestions)
      ? body.suggestions.filter((s: any) => typeof s === 'string' && s.trim()).slice(0, 6).map((s: string) => s.slice(0, 120))
      : []

    const service: any = createServiceClient()
    const { error } = await service.from('cms_content').upsert({
      page_type: SECTION.page_type,
      section_key: SECTION.section_key,
      title: 'AI Chatbot Settings',
      content: JSON.stringify({ enabled, welcome_message, disabled_message, system_prompt, suggestions }),
      is_published: true,
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'page_type,section_key' }) as any

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await logActivity({
      adminId: profile.id, adminName: profile.full_name || profile.email,
      action: enabled ? '🤖 Updated chatbot settings (enabled)' : '🤖 Updated chatbot settings (disabled)',
      category: 'content',
      newValue: { enabled, welcome_message: welcome_message.slice(0, 80), suggestions: suggestions.length },
    })

    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
