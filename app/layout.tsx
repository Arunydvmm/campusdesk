import type { Metadata } from "next";
import "./globals.css";
import TopLoadingBar from "@/components/TopLoadingBar";
import PageTransition from "@/components/PageTransition";

export const metadata: Metadata = {
  metadataBase: new URL('https://campusdesk-uak2.vercel.app'),
  title: {
    default: 'CampusDesk \u2014 AKTU Study Materials, Notes & PYQs',
    template: '%s | CampusDesk'
  },
  description: 'Free study materials for AKTU students. Download notes, previous year questions, solved papers and syllabus for BCA, B.Tech CSE, B.Tech IT, MCA and more.',
  keywords: ['AKTU', 'study materials', 'notes', 'PYQs', 'BCA', 'B.Tech', 'MCA', 'previous year questions', 'syllabus', 'AKTU notes', 'free study material'],
  authors: [{ name: 'CampusDesk' }],
  creator: 'CampusDesk',
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://campusdesk-uak2.vercel.app',
    siteName: 'CampusDesk',
    title: 'CampusDesk \u2014 AKTU Study Materials, Notes & PYQs',
    description: 'Free study materials for AKTU students.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'CampusDesk' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CampusDesk \u2014 AKTU Study Materials',
    description: 'Free notes, PYQs, solved papers for AKTU students.',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#2563eb" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="CampusDesk" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
        <style>{`
          *, *::before, *::after { box-sizing: border-box; }
          html, body { margin: 0; padding: 0; }
          body {
            font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;
            background: #ffffff;
            color: #111827;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            min-height: 100vh;
          }
          a { color: inherit; }
          img { max-width: 100%; }
        `}</style>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": "CampusDesk",
            "url": "https://campusdesk-uak2.vercel.app",
            "description": "Free AKTU study materials",
            "potentialAction": {
              "@type": "SearchAction",
              "target": "https://campusdesk-uak2.vercel.app/notes?q={search_term}",
              "query-input": "required name=search_term"
            }
          }) }}
        />
      </head>
      <body>
        <TopLoadingBar />
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
