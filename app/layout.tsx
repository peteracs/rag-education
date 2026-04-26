import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { Footer } from '@/components/marketing/footer';
import { Nav } from '@/components/marketing/nav';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const geistSans = Geist({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  display: 'swap',
});

// Resolve the canonical site origin in this priority order:
//   1. NEXT_PUBLIC_SITE_URL — explicit override if you attach a custom domain
//   2. VERCEL_PROJECT_PRODUCTION_URL — stable production URL on Vercel
//   3. VERCEL_URL — per-deploy preview URL on Vercel
//   4. http://localhost:3000 — local dev fallback
// All three Vercel vars are injected automatically; no dashboard setup needed.
const SITE_ORIGIN =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: 'RAG Education — End-to-end RAG for engineers',
    template: '%s — RAG Education',
  },
  description:
    'An internal knowledge base that teaches Retrieval-Augmented Generation end-to-end: chunking, embeddings, vector stores, retrievers, query engines, evaluation and production. Built around the LlamaIndex framework.',
  keywords: [
    'RAG',
    'Retrieval-Augmented Generation',
    'LlamaIndex',
    'embeddings',
    'vector database',
    'LLM',
    'engineering knowledge base',
  ],
  authors: [{ name: 'RAG Education' }],
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0e14' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-foreground focus:px-3 focus:py-2 focus:text-background"
        >
          Skip to content
        </a>
        <TooltipProvider>
          <Nav />
          <main id="main" className="relative">
            {children}
          </main>
          <Footer />
        </TooltipProvider>
        <Analytics />
      </body>
    </html>
  );
}
