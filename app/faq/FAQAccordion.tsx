'use client'
import { useState } from 'react'

export default function FAQAccordion({ faqs }: { faqs: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {faqs.map((faq, i) => (
        <div key={i} style={{ background: '#fff', borderRadius: 14, border: `1.5px solid ${open === i ? '#bbf7d0' : '#f1f5f9'}`, overflow: 'hidden', transition: 'border-color 0.2s', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <button type="button" onClick={() => setOpen(open === i ? null : i)}
            style={{ width: '100%', padding: '18px 22px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, textAlign: 'left' as any }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.4 }}>{faq.q}</span>
            <span style={{ fontSize: 20, color: '#059669', flexShrink: 0, transform: open === i ? 'rotate(45deg)' : 'rotate(0)', transition: 'transform 0.25s ease', fontWeight: 400 }}>+</span>
          </button>
          <div style={{ maxHeight: open === i ? 300 : 0, overflow: 'hidden', transition: 'max-height 0.3s ease' }}>
            <div style={{ padding: '0 22px 20px', fontSize: 15, color: '#475569', lineHeight: 1.7 }}>
              {faq.a}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
