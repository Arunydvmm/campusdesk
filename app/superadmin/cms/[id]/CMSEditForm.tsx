'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function CMSEditForm({ content }: { content: any }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true); setMsg(null)
    const fd = new FormData(e.currentTarget)
    try {
      const res = await fetch('/api/cms/' + content.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title:            fd.get('title'),
          meta_title:       fd.get('meta_title'),
          meta_description: fd.get('meta_description'),
          is_published:     fd.get('is_published') === 'true',
          content:          fd.get('content'),
        }),
      })
      const json = await res.json()
      if (res.ok) { setMsg({ text: '✅ Saved!', ok: true }); router.refresh() }
      else setMsg({ text: json.error || 'Failed', ok: false })
    } catch (err: any) {
      setMsg({ text: err.message, ok: false })
    } finally { setLoading(false) }
  }

  const inp: any = { width: '100%', padding: '10px 12px', border: '1.5px solid #e2e8f0', borderRadius: 8, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: '#fff' }
  const lbl: any = { display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 6 }

  return (
    <form onSubmit={handleSubmit} style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #f1f5f9', padding: 28, boxShadow: '0 2px 8px rgba(0,0,0,0.04)', display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'ui-sans-serif,system-ui,sans-serif' }}>
      {msg && <div style={{ padding: '12px 16px', borderRadius: 10, fontSize: 14, background: msg.ok ? '#f0fdf4' : '#fef2f2', color: msg.ok ? '#16a34a' : '#dc2626', border: `1px solid ${msg.ok ? '#bbf7d0' : '#fecaca'}` }}>{msg.text}</div>}

      <div>
        <label style={lbl}>Title</label>
        <input name="title" defaultValue={content.title || ''} style={inp} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Content (JSON or text)</label>
        <textarea name="content" rows={8} defaultValue={typeof content.content === 'string' ? content.content : JSON.stringify(content.content, null, 2)} style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Meta Title (SEO)</label>
        <input name="meta_title" defaultValue={content.meta_title || ''} style={inp} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Meta Description (SEO)</label>
        <textarea name="meta_description" rows={2} defaultValue={content.meta_description || ''} style={{ ...inp, resize: 'vertical' as any }} disabled={loading} />
      </div>
      <div>
        <label style={lbl}>Published Status</label>
        <select name="is_published" defaultValue={content.is_published ? 'true' : 'false'} style={{ ...inp, cursor: 'pointer' }} disabled={loading}>
          <option value="true">Published</option>
          <option value="false">Draft</option>
        </select>
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <button type="submit" disabled={loading} style={{ padding: '12px 24px', background: 'linear-gradient(135deg,#7c3aed,#6d28d9)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1 }}>
          {loading ? '⏳ Saving…' : '💾 Save Changes'}
        </button>
        <button type="button" onClick={() => router.push('/superadmin/cms')} style={{ padding: '12px 20px', background: '#f1f5f9', color: '#374151', fontWeight: 600, fontSize: 15, border: 'none', borderRadius: 10, cursor: 'pointer' }}>
          Cancel
        </button>
      </div>
    </form>
  )
}
