export const dynamic = 'force-dynamic'

import { NextResponse } from 'next/server'

const NVIDIA_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'
const MODEL = process.env.NVIDIA_MODEL || 'meta/llama-3.1-8b-instruct'

const SYSTEM_PROMPT = `You are CampusDeskAKTU Assistant, a helpful AI chatbot for CampusDeskAKTU — a free platform providing AKTU (Dr. A.P.J. Abdul Kalam Technical University) study materials.

You help students find notes, previous year questions (PYQs), syllabus, solved papers, lab manuals and assignments for BCA, B.Tech CSE, B.Tech IT, MCA and other AKTU courses.

Guidelines:
- Answer questions about AKTU courses, semesters, subjects and exam preparation helpfully.
- When relevant, point users to site sections: /notes, /pyqs, /syllabus, /solved-papers, /lab-manuals, /study-material, /courses, /search?q=...
- Keep answers concise and student-friendly.
- If asked something unrelated, politely steer back to study help.
- Never claim to be affiliated with AKTU officially.`

type ChatMessage = { role: 'user' | 'assistant'; content: string }

export async function POST(request: Request) {
  try {
    const apiKey = process.env.NVIDIA_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'Chat is not configured' }, { status: 503 })
    }

    const body = await request.json()
    const messages = Array.isArray(body?.messages) ? body.messages : []

    const clean = messages
      .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.content === 'string' && m.content.trim())
      .slice(-20)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 4000) })) as ChatMessage[]

    if (clean.length === 0 || clean[clean.length - 1].role !== 'user') {
      return NextResponse.json({ error: 'Invalid messages' }, { status: 400 })
    }

    const res = await fetch(NVIDIA_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...clean],
        temperature: 0.7,
        max_tokens: 800,
        stream: false,
      }),
    })

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      console.error('NVIDIA chat error', res.status, text.slice(0, 300))
      return NextResponse.json({ error: 'Assistant is unavailable right now' }, { status: 502 })
    }

    const data = await res.json()
    const reply = data?.choices?.[0]?.message?.content
    if (typeof reply !== 'string' || !reply.trim()) {
      return NextResponse.json({ error: 'Empty response' }, { status: 502 })
    }

    return NextResponse.json({ reply: reply.trim() })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Internal error' }, { status: 500 })
  }
}
