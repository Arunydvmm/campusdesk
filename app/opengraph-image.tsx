import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const alt = 'CampusDeskAKTU — Free AKTU Study Materials'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #1e3a8a 0%, #4338ca 50%, #6d28d9 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 72, marginBottom: 20 }}>🎓</div>
        <div style={{ fontSize: 64, fontWeight: 900, color: '#ffffff', marginBottom: 16, textAlign: 'center' }}>
          CampusDeskAKTU
        </div>
        <div style={{ fontSize: 28, color: 'rgba(255,255,255,0.85)', textAlign: 'center', maxWidth: 800 }}>
          Free AKTU Notes, PYQs & Study Materials
        </div>
        <div style={{ marginTop: 32, display: 'flex', gap: 16 }}>
          {['BCA', 'B.Tech CSE', 'B.Tech IT', 'MCA'].map(c => (
            <div key={c} style={{ padding: '8px 20px', background: 'rgba(255,255,255,0.15)', borderRadius: 999, color: '#fff', fontSize: 18, fontWeight: 600 }}>
              {c}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  )
}
