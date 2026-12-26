// IndexNow — pings Bing (and downstream AI search: ChatGPT search, Copilot)
// whenever catalog content changes, so new pages get discovered fast.
const KEY = '564c066d5940402094cff51e7f2f0051'
const BASE = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'

const URLS = [
  '/',
  '/courses',
  '/notes',
  '/pyqs',
  '/syllabus',
  '/solved-papers',
  '/lab-manuals',
  '/study-material',
  '/notices',
  '/subjects',
  '/llms.txt',
  '/llms-full.txt',
  '/sitemap.xml',
]

export async function pingIndexNow(): Promise<void> {
  try {
    const host = new URL(BASE).host
    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key: KEY,
        keyLocation: `${BASE}/${KEY}.txt`,
        urlList: URLS.map(p => `${BASE}${p}`),
      }),
    })
  } catch {}
}
