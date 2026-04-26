'use client';

import { ExternalLink, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BrandMark, Wordmark } from './brand-mark';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/kb', label: 'Knowledge Base' },
  { href: '/curriculum', label: 'Curriculum' },
  { href: '/examples', label: 'Examples' },
] as const;

// The 2026 market-intelligence infographic lives in /public as a self-contained
// HTML page (own dark theme, own nav, Tailwind + Chart.js via CDN). It's exposed
// under /infographics via a rewrite in next.config.ts. We render it with a plain
// <a target="_blank"> so the user keeps their place in the main learning site.
const INFOGRAPHICS_HREF = '/infographics';

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional — close on route change.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-[background-color,border-color,backdrop-filter] duration-200',
        scrolled || open
          ? 'border-b border-border/60 bg-background/85 backdrop-blur-md'
          : 'border-b border-transparent bg-background/0',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="RAG Education">
          <BrandMark />
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'text-foreground'
                    : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                )}
                aria-current={active ? 'page' : undefined}
              >
                {link.label}
              </Link>
            );
          })}
          <a
            href={INFOGRAPHICS_HREF}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
          >
            Infographics
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Button
            asChild
            size="sm"
            variant="ghost"
            className="hidden h-9 px-2 text-muted-foreground sm:inline-flex"
          >
            <a
              href="https://github.com/run-llama/llama_index"
              target="_blank"
              rel="noreferrer noopener"
              aria-label="LlamaIndex on GitHub"
            >
              <span className="hidden lg:inline">LlamaIndex</span>
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
          <Button asChild size="sm" variant="brand" className="hidden sm:inline-flex">
            <Link href="/kb">Start learning</Link>
          </Button>
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav-panel"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div
        id="mobile-nav-panel"
        className={cn(
          'md:hidden overflow-hidden border-t border-border/60 bg-background/95 backdrop-blur-md transition-[max-height,opacity] duration-300 ease-out',
          open ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0',
        )}
      >
        <nav
          className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 sm:px-6"
          aria-label="Mobile"
        >
          {NAV_LINKS.map((link) => {
            const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
                aria-current={active ? 'page' : undefined}
              >
                {link.label}
              </Link>
            );
          })}
          <a
            href={INFOGRAPHICS_HREF}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <span>Infographics</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <Button asChild size="lg" variant="brand" className="mt-2">
            <Link href="/kb">Start learning</Link>
          </Button>
        </nav>
      </div>
    </header>
  );
}
