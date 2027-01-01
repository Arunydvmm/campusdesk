import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/superadmin',
          '/student',
          '/track',
          '/api/',
          '/sign-in',
          '/sign-up',
          '/admin-login',
          '/superadmin-login',
          '/_next/',
        ],
      },
      // Explicitly welcome AI/search crawlers so the catalog is citable by
      // ChatGPT, Claude, Perplexity, Gemini, Copilot, etc. (GEO).
      {
        userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'meta-externalagent', 'CCBot', 'Bytespider'],
        allow: '/',
        disallow: ['/admin', '/superadmin', '/student', '/track', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
