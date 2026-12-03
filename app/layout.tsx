import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CampusDesk - Your Complete Academic Resource Hub",
  description: "Access quality notes, PYQs, solved papers, and resources for AKTU courses",
  keywords: ["AKTU", "BCA", "B.Tech", "notes", "previous year questions", "study materials"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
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
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
