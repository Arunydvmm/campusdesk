'use client'

import { useState, useEffect } from 'react'

const inp: React.CSSProperties = {
  width: '100%', padding: '10px 14px', border: '1.5px solid #e2e8f0', borderRadius: 10,
  fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff',
}

export default function ChatbotSettings() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [welcome, setWelcome] = useState('')
  const [disabledMsg, setDisabledMsg] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [suggestions, setSuggestions] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    fetch('/api/superadmin/chatbot')
      .then(r => r.json())
      .then(d => {
        setEnabled(d.enabled !== false)
        setWelcome(d.welcome_message || '')
        setDisabledMsg(d.disabled_message || '')
        setSystemPrompt(d.system_prompt || '')
        setSuggestions((d.suggestions || []).join('\n'))
      })
      .catch(() => setEnabled(true))
  }, [])

  async function save() {
    setSaving(true); setMsg('')
    try {
      const res = await fetch('/api/superadmin/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: !!enabled,
          welcome_message: welcome,
          disabled_message: disabledMsg,
          system_prompt: systemPrompt,
          suggestions: suggestions.split('\n').map(s => s.trim()).filter(Boolean),
        }),
      })
      const j = await res.json()
      setMsg(res.ok ? '✅ Settings saved' : (j.error || 'Failed to save'))
    } catch (e: any) {
      setMsg(e.message || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  if (enabled === null) {
    return <div style={{ padding: 60, textAlign: 'center', color: '#64748b' }}>Loading…</div>
  }

  return (
    <div style={{ padding: '32px 28px', maxWidth: 760, margin: '0 auto' }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: '#0f172a', margin: '0 0 6px' }}>🤖 AI Chatbot</h1>
      <p style={{ fontSize: 14, color: '#64748b', margin: '0 0 24px' }}>
        Configure the floating assistant on the public site. The chatbot is always restricted to
        CampusDeskAKTU and study-related topics — custom instructions below are added on top of those rules.
      </p>

      {/* Enable toggle */}
      <div style={{
        background: enabled ? '#f0fdf4' : '#fef2f2',
        border: `1.5px solid ${enabled ? '#bbf7d0' : '#fecaca'}`,
        borderRadius: 16, padding: '20px 24px', marginBottom: 24,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16,
      }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16, color: enabled ? '#15803d' : '#dc2626' }}>
            {enabled ? 'Chatbot is LIVE' : 'Chatbot is DISABLED'}
          </div>
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>
            {enabled ? 'Visitors see the chat bubble on all public pages.' : 'The chat bubble is hidden from visitors.'}
          </div>
        </div>
        <button
          onClick={() => setEnabled(!enabled)}
          style={{
            padding: '12px 28px', border: 'none', borderRadius: 10, cursor: 'pointer',
            fontWeight: 800, fontSize: 15,
            background: enabled ? '#dc2626' : '#16a34a', color: '#fff',
          }}
        >
          {enabled ? 'Disable Chatbot' : 'Enable Chatbot'}
        </button>
      </div>

      {/* Welcome message */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px', marginBottom: 24 }}>
        <label style={{ display: 'block', fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 8 }}>
          Welcome message
        </label>
        <textarea
          value={welcome}
          onChange={e => setWelcome(e.target.value)}
          rows={2}
          maxLength={500}
          style={{ ...inp, resize: 'vertical' }}
          placeholder="Hi! I'm the CampusDeskAKTU assistant…"
        />
      </div>

      {/* Disabled message */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px', marginBottom: 24, opacity: enabled ? 0.5 : 1 }}>
        <label style={{ display: 'block', fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 4 }}>
          Disabled message
        </label>
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
          Shown to visitors when the chatbot is disabled — the chat bubble stays visible and opens this message.
        </div>
        <textarea
          value={disabledMsg}
          onChange={e => setDisabledMsg(e.target.value)}
          rows={2}
          maxLength={500}
          style={{ ...inp, resize: 'vertical' }}
          placeholder="The AI assistant is currently unavailable…"
        />
      </div>

      {/* Suggestions */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px', marginBottom: 24 }}>
        <label style={{ display: 'block', fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 4 }}>
          Suggestion prompts
        </label>
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>One per line — shown as quick-reply chips under the welcome message (max 6).</div>
        <textarea
          value={suggestions}
          onChange={e => setSuggestions(e.target.value)}
          rows={4}
          style={{ ...inp, resize: 'vertical', fontFamily: 'inherit' }}
          placeholder={'Find BCA notes\nAKTU PYQs for Semester 3\nHow do I download resources?'}
        />
      </div>

      {/* Custom system prompt */}
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '20px 24px', marginBottom: 24 }}>
        <label style={{ display: 'block', fontWeight: 700, fontSize: 14, color: '#0f172a', marginBottom: 4 }}>
          Custom instructions (optional)
        </label>
        <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
          Added on top of the built-in rules. The assistant will still refuse off-topic questions
          (politics, entertainment, personal advice, etc.) no matter what you write here.
        </div>
        <textarea
          value={systemPrompt}
          onChange={e => setSystemPrompt(e.target.value)}
          rows={6}
          maxLength={4000}
          style={{ ...inp, resize: 'vertical', fontFamily: 'inherit' }}
          placeholder="e.g. Always mention that PYQs are available for the last 10 years. Encourage students to check /pyqs first."
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button
          onClick={save}
          disabled={saving}
          style={{
            padding: '12px 32px', border: 'none', borderRadius: 10, cursor: saving ? 'wait' : 'pointer',
            fontWeight: 800, fontSize: 15, background: '#4c1d95', color: '#fff', opacity: saving ? 0.7 : 1,
          }}
        >
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
        {msg && <span style={{ fontSize: 14, fontWeight: 600, color: msg.startsWith('✅') ? '#16a34a' : '#dc2626' }}>{msg}</span>}
      </div>
    </div>
  )
}
