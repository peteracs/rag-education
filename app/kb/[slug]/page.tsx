import { ArrowLeft, ArrowUpRight, BookOpen, Clock, Hash } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { KbArticleBody } from '@/components/kb/kb-article-body';
import { TermText } from '@/components/ui/term';
import { getGlossaryEntry, listGlossaryEntries } from '@/lib/glossary';
import { kbCategoryStyles, kbIconFor } from '@/lib/kb';
import {
  estimateReadingMinutes,
  extractJumpTargets,
  type JumpVariant,
  parseArticleBlocks,
} from '@/lib/kb-blocks';
import { cn } from '@/lib/utils';

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return listGlossaryEntries().map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = getGlossaryEntry(slug);
  if (!entry) return {};
  return {
    title: entry.term,
    description: entry.short,
  };
}

export default async function KbArticlePage({ params }: Props) {
  const { slug } = await params;
  const entry = getGlossaryEntry(slug);
  if (!entry) notFound();

  const paragraphs = entry.body;
  const blocks = parseArticleBlocks(paragraphs);
  const readingMinutes = estimateReadingMinutes(paragraphs);
  const jumpTargets = extractJumpTargets(blocks);
  const showSidebar = jumpTargets.length >= 2;

  const Icon = kbIconFor(entry);
  const categoryStyle = kbCategoryStyles[entry.category];
  const allEntries = listGlossaryEntries();
  const idx = allEntries.findIndex((e) => e.slug === entry.slug);
  const prev = idx > 0 ? allEntries[idx - 1] : undefined;
  const next = idx >= 0 && idx < allEntries.length - 1 ? allEntries[idx + 1] : undefined;

  const relatedEntries = (entry.related ?? [])
    .map((s) => getGlossaryEntry(s))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  return (
    <article>
      <header className="relative overflow-hidden border-b border-border/60">
        <div
          aria-hidden="true"
          className="bg-grid absolute inset-0 -z-20 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent_75%)]"
        />
        <div aria-hidden="true" className="bg-mesh absolute inset-0 -z-10" />

        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Link
            href="/kb"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back to library
          </Link>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-start">
            <span
              className={cn(
                'inline-flex size-14 shrink-0 items-center justify-center rounded-2xl border shadow-xs',
                categoryStyle.chip,
              )}
            >
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-[0.1em]',
                    categoryStyle.chip,
                  )}
                >
                  {categoryStyle.label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-0.5 text-[0.7rem] font-medium text-muted-foreground backdrop-blur">
                  <Hash aria-hidden="true" className="size-3" />
                  Article {String(entry.order).padStart(2, '0')}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-0.5 text-[0.7rem] font-medium text-muted-foreground backdrop-blur">
                  <Clock aria-hidden="true" className="size-3" />
                  {readingMinutes}-min read
                </span>
              </div>

              <h1 className="mt-4 text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
                {entry.term}
              </h1>

              {entry.aka && entry.aka.length > 0 ? (
                <p className="mt-3 font-mono text-[0.8125rem] text-muted-foreground">
                  {entry.aka.join('  ·  ')}
                </p>
              ) : null}
            </div>
          </div>

          <aside className="mt-8 rounded-2xl border border-brand/30 bg-brand/5 p-5 shadow-xs sm:p-6">
            <p className="flex items-center gap-1.5 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
              <BookOpen aria-hidden="true" className="size-3.5" />
              TL;DR
            </p>
            <p className="mt-2 text-pretty text-[1rem] leading-[1.7] text-foreground">
              <TermText excludeSlug={entry.slug}>{entry.short}</TermText>
            </p>
          </aside>
        </div>
      </header>

      <div
        className={cn(
          'mx-auto px-4 py-12 sm:px-6 lg:px-8 lg:py-16',
          showSidebar
            ? 'max-w-6xl lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12'
            : 'max-w-3xl',
        )}
      >
        <div className="min-w-0">
          {showSidebar ? (
            <nav
              aria-label="On this page"
              className="mb-8 rounded-2xl border border-border/60 bg-muted/30 p-4 lg:hidden"
            >
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                On this page
              </p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {jumpTargets.map((target) => (
                  <li key={target.id}>
                    <a
                      href={`#${target.id}`}
                      className={cn(
                        'inline-flex max-w-full items-center gap-1.5 rounded-full border bg-background/80 px-3 py-1 text-[0.75rem] font-medium transition-colors',
                        jumpChipClass(target.variant),
                      )}
                    >
                      <span className="truncate">{target.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}

          <KbArticleBody paragraphs={paragraphs} excludeSlug={entry.slug} />

          {relatedEntries.length > 0 ? (
            <section className="mt-16 border-t border-border/60 pt-10">
              <header className="flex items-center gap-2">
                <span className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-brand">
                  Related articles
                </span>
                <span className="h-px flex-1 bg-border/60" />
              </header>

              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {relatedEntries.map((r) => {
                  const RelatedIcon = kbIconFor(r);
                  const style = kbCategoryStyles[r.category];
                  return (
                    <li key={r.slug}>
                      <Link
                        href={`/kb/${r.slug}`}
                        className="group flex h-full items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xs transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-md"
                      >
                        <span
                          className={cn(
                            'inline-flex size-9 shrink-0 items-center justify-center rounded-lg border',
                            style.chip,
                          )}
                        >
                          <RelatedIcon aria-hidden="true" className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-[0.9375rem] font-semibold text-foreground">
                              {r.term}
                            </span>
                            <ArrowUpRight
                              aria-hidden="true"
                              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            />
                          </span>
                          <span className="mt-1 line-clamp-2 text-[0.8125rem] leading-snug text-muted-foreground">
                            {r.short}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <nav aria-label="Curriculum navigation" className="mt-14 grid gap-3 sm:grid-cols-2">
            {prev ? (
              <Link
                href={`/kb/${prev.slug}`}
                className="group flex flex-col gap-1 rounded-xl border border-border bg-card p-4 transition-colors hover:border-brand/40"
              >
                <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  <ArrowLeft className="size-3.5" /> Previous
                </span>
                <span className="font-semibold text-foreground group-hover:text-brand">
                  {prev.term}
                </span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/kb/${next.slug}`}
                className="group flex flex-col items-end gap-1 rounded-xl border border-border bg-card p-4 text-right transition-colors hover:border-brand/40"
              >
                <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Next <ArrowUpRight className="size-3.5" />
                </span>
                <span className="font-semibold text-foreground group-hover:text-brand">
                  {next.term}
                </span>
              </Link>
            ) : null}
          </nav>
        </div>

        {showSidebar ? (
          <aside className="hidden lg:block">
            <nav
              aria-label="On this page"
              className="sticky top-24 rounded-2xl border border-border/60 bg-muted/30 p-5"
            >
              <p className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                On this page
              </p>
              <ul className="mt-3 space-y-2">
                {jumpTargets.map((target) => (
                  <li key={target.id}>
                    <a
                      href={`#${target.id}`}
                      className={cn(
                        'block rounded-lg border border-transparent px-3 py-2 text-[0.8125rem] leading-snug transition-colors hover:border-border/60 hover:bg-background/70',
                        tocItemClass(target.variant),
                      )}
                    >
                      <span className="mr-1.5 inline-block size-1.5 translate-y-[-2px] rounded-full align-middle bg-current opacity-70" />
                      {target.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        ) : null}
      </div>
    </article>
  );
}

function jumpChipClass(variant: JumpVariant): string {
  switch (variant) {
    case 'critical':
      return 'border-destructive/30 text-destructive hover:bg-destructive/5';
    case 'warning':
      return 'border-accent-amber/40 text-accent-amber hover:bg-accent-amber/[0.07]';
    case 'success':
      return 'border-success/30 text-success hover:bg-success/[0.07]';
    case 'info':
      return 'border-accent-cyan/30 text-accent-cyan hover:bg-accent-cyan/[0.07]';
    case 'stat':
      return 'border-accent-2/30 text-accent-2 hover:bg-accent-2/[0.07]';
    case 'analogy':
      return 'border-accent-cyan/30 text-accent-cyan hover:bg-accent-cyan/[0.07]';
    case 'pipeline':
      return 'border-brand/30 text-brand hover:bg-brand/[0.07]';
    case 'compare':
      return 'border-accent-2/30 text-accent-2 hover:bg-accent-2/[0.07]';
    case 'tldr':
      return 'border-brand/30 text-brand hover:bg-brand/[0.07]';
    case 'steps':
      return 'border-brand/30 text-brand hover:bg-brand/[0.07]';
    case 'faq':
      return 'border-accent-2/30 text-accent-2 hover:bg-accent-2/[0.07]';
    case 'specimen':
      return 'border-accent-cyan/30 text-accent-cyan hover:bg-accent-cyan/[0.07]';
    case 'heading':
      return 'border-foreground/15 text-foreground hover:bg-muted';
    case 'fact':
      return 'border-border text-foreground hover:bg-muted';
    default:
      return 'border-border text-muted-foreground hover:bg-background';
  }
}

function tocItemClass(variant: JumpVariant): string {
  switch (variant) {
    case 'critical':
      return 'text-destructive';
    case 'warning':
      return 'text-accent-amber';
    case 'success':
      return 'text-success';
    case 'info':
      return 'text-accent-cyan';
    case 'stat':
      return 'text-accent-2';
    case 'analogy':
      return 'text-accent-cyan';
    case 'pipeline':
      return 'text-brand';
    case 'compare':
      return 'text-accent-2';
    case 'tldr':
      return 'text-brand font-semibold';
    case 'steps':
      return 'text-brand';
    case 'faq':
      return 'text-accent-2';
    case 'specimen':
      return 'text-accent-cyan';
    case 'heading':
      return 'text-foreground font-semibold';
    case 'fact':
      return 'text-foreground';
    default:
      return 'text-muted-foreground';
  }
}
