import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import TopLoadingBar from "@/components/TopLoadingBar";
import PageTransition from "@/components/PageTransition";
import JsonLd from "@/components/JsonLd";
import ChatWidget from "@/components/ChatWidget";
import PageTracker from "@/components/PageTracker";
import PushOptIn from "@/components/PushOptIn";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://campusdeskaktu.online'
const SITE_NAME = 'CampusDeskAKTU'
const SITE_DESC = 'Free AKTU study materials — notes, previous year questions (PYQs), solved papers, syllabus, assignments and lab manuals for BCA, B.Tech CSE, B.Tech IT, MCA and all semesters.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'CampusDeskAKTU — Free AKTU Notes, PYQs, Syllabus & Assignments',
    template: '%s | CampusDeskAKTU'
  },
  description: SITE_DESC,
  keywords: ['AKTU notes', 'AKTU PYQ', 'AKTU previous year questions', 'AKTU syllabus', 'AKTU assignment', 'BCA notes', 'BCA PYQ', 'B.Tech notes', 'B.Tech PYQ', 'MCA notes', 'study materials', 'free study material', 'AKTU study material', 'Dr A.P.J. Abdul Kalam Technical University', 'lab manual', 'solved papers'],
  authors: [{ name: 'CampusDeskAKTU' }],
  creator: 'CampusDeskAKTU',
  publisher: 'CampusDeskAKTU',
  category: 'education',
  applicationName: 'CampusDeskAKTU',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'CampusDeskAKTU — Free AKTU Notes, PYQs, Syllabus & Assignments',
    description: SITE_DESC,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CampusDeskAKTU — Free AKTU Notes, PYQs & Syllabus',
    description: SITE_DESC,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  verification: {
    other: { 'msvalidate.01': '0E470795FC034CD4429FD2B3F2252F31' },
  },
  icons: {
    icon: '/favicon.ico', // Fallback - actual favicon loaded dynamically in head
    apple: '/apple-touch-icon.png',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Fetch favicon URL from CMS (fallback to default)
  let faviconUrl = '/favicon.ico'
  try {
    const { createServiceClient } = await import('@/lib/supabase/server')
    const supabase = createServiceClient()
    const { data } = await supabase
      .from('cms_content')
      .select('content')
      .eq('page_type', 'system')
      .eq('section_key', 'favicon')
      .eq('is_published', true)
      .maybeSingle() as any
    if (data?.content) {
      faviconUrl = data.content
    }
  } catch {}

  return (
    <html lang="en" className={inter.variable}>
      <head>
        <link rel="icon" href={faviconUrl} />
        <link rel="apple-touch-icon" href={faviconUrl} />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#2563eb" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="CampusDeskAKTU" />
        <link rel="manifest" href="/manifest.json" />
        <style>{`
          *, *::before, *::after { box-sizing: border-box; }
          html, body { margin: 0; padding: 0; }
          body {
            font-family: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
            background: #ffffff;
            color: #111827;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            min-height: 100vh;
          }
          a { color: inherit; }
          img { max-width: 100%; }
        `}</style>
        <JsonLd data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": `${SITE_URL}/#organization`,
              "name": "CampusDeskAKTU",
              "url": SITE_URL,
              "logo": `${SITE_URL}/favicon.ico`,
              "description": SITE_DESC,
              "inLanguage": "en",
              "areaServed": { "@type": "Country", "name": "India" },
              "contactPoint": {
                "@type": "ContactPoint",
                "email": "campusdeskaktu@gmail.com",
                "contactType": "customer support",
                "availableLanguage": ["English", "Hindi"]
              },
              "knowsAbout": ["AKTU", "Dr. A.P.J. Abdul Kalam Technical University", "study materials", "previous year question papers", "BCA", "B.Tech", "MCA", "BBA", "MBA"]
            },
            {
              "@type": "WebSite",
              "@id": `${SITE_URL}/#website`,
              "name": "CampusDeskAKTU",
              "url": SITE_URL,
              "description": SITE_DESC,
              "publisher": { "@id": `${SITE_URL}/#organization` },
              "potentialAction": {
                "@type": "SearchAction",
                "target": {
                  "@type": "EntryPoint",
                  "urlTemplate": `${SITE_URL}/search?q={search_term}`
                },
                "query-input": "required name=search_term"
              }
            }
          ]
        }} />
      </head>
      <body>
        <TopLoadingBar />
        <PageTransition>{children}</PageTransition>
        <ChatWidget />
        <PageTracker />
        <PushOptIn />
      </body>
    </html>
  );
}
