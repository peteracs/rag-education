'use client';

import { ArrowRight, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useDeferredValue, useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { type GlossaryCategory, type GlossaryEntry, groupGlossaryByCategory } from '@/lib/glossary';
import { KB_FILTER_LABELS, KB_FILTERS, type KbFilter, kbCategoryStyles, kbIconFor } from '@/lib/kb';
import { cn } from '@/lib/utils';

const ORDERED_CATEGORIES: GlossaryCategory[] = [
  'foundations',
  'indexing',
  'retrieval',
  'generation',
  'evaluation',
  'production',
];

export function KbLibrary() {
  const [filter, setFilter] = useState<KbFilter>('all');
  const [rawQuery, setRawQuery] = useState('');
  const query = useDeferredValue(rawQuery.trim().toLowerCase());

  const grouped = useMemo(() => groupGlossaryByCategory(), []);

  const filtered = useMemo(() => {
    const out: Record<GlossaryCategory, GlossaryEntry[]> = {
      foundations: [],
      indexing: [],
      retrieval: [],
      generation: [],
      evaluation: [],
      production: [],
    };
    for (const cat of ORDERED_CATEGORIES) {
      if (filter !== 'all' && filter !== cat) continue;
      for (const entry of grouped[cat]) {
        if (query.length > 0) {
          const haystack = [entry.term, entry.short, ...(entry.aka ?? []), entry.category]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(query)) continue;
        }
        out[cat].push(entry);
      }
    }
    return out;
  }, [filter, grouped, query]);

  const totalMatches = ORDERED_CATEGORIES.reduce((sum, cat) => sum + filtered[cat].length, 0);

  return (
    <section id="library" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-8 flex flex-col gap-3">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
          Library
        </span>
        <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
          The full RAG curriculum.
        </h2>
        <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
          Fifteen articles, six categories, ordered to read top-to-bottom. Filter, search, or jump
          straight to whatever you need.
        </p>
      </div>

      <div className="sticky top-16 z-30 -mx-4 mb-8 border-y border-border/60 bg-background/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              placeholder="Search articles, e.g. embeddings, BM25, eval…"
              value={rawQuery}
              onChange={(e) => setRawQuery(e.target.value)}
              className="pl-9 pr-9"
              aria-label="Search the knowledge base"
            />
            {rawQuery.length > 0 ? (
              <button
                type="button"
                onClick={() => setRawQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
          <div
            className="-mx-1 flex flex-1 items-center gap-1 overflow-x-auto pb-1 sm:flex-none sm:overflow-visible sm:pb-0"
            role="tablist"
            aria-label="Filter by category"
          >
            {KB_FILTERS.map((f) => {
              const active = filter === f;
              return (
                <button
                  type="button"
                  key={f}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f)}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1.5 text-[0.8rem] font-medium transition-colors',
                    active
                      ? 'border-brand bg-brand text-brand-foreground'
                      : 'border-border bg-background text-muted-foreground hover:border-brand/40 hover:text-foreground',
                  )}
                >
                  {KB_FILTER_LABELS[f]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {totalMatches === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-muted/40 p-10 text-center">
          <p className="font-medium text-foreground">No articles match.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search term or clear the filter.
          </p>
        </div>
      ) : null}

      <div className="space-y-12">
        {ORDERED_CATEGORIES.map((cat) => {
          const entries = filtered[cat];
          if (entries.length === 0) return null;
          const meta = kbCategoryStyles[cat];
          const Icon = meta.icon;
          return (
            <div key={cat} id={cat} className="scroll-mt-32">
              <div className="mb-4 flex items-end justify-between gap-4 border-b border-border/60 pb-3">
                <div className="flex items-center gap-3">
                  <span className={cn('grid size-9 place-items-center rounded-md', meta.chip)}>
                    <Icon className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold tracking-tight text-foreground">
                      {meta.label}
                    </h3>
                    <p className="text-[0.85rem] text-muted-foreground">{meta.description}</p>
                  </div>
                </div>
                <span className="hidden text-[0.75rem] font-medium uppercase tracking-[0.14em] text-muted-foreground sm:inline">
                  {entries.length} {entries.length === 1 ? 'article' : 'articles'}
                </span>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {entries.map((entry) => (
                  <KbTermCard key={entry.slug} entry={entry} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function KbTermCard({ entry }: { entry: GlossaryEntry }) {
  const Icon = kbIconFor(entry);
  const meta = kbCategoryStyles[entry.category];

  return (
    <li>
      <Link
        href={`/kb/${entry.slug}`}
        className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <Card className="flex h-full flex-col transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-brand/40 group-hover:shadow-md">
          <CardHeader className="space-y-3 pb-3">
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  'inline-flex size-9 items-center justify-center rounded-md border',
                  meta.chip,
                )}
              >
                <Icon className="size-4" />
              </span>
              <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
                {String(entry.order).padStart(2, '0')}
              </span>
            </div>
            <CardTitle className="text-[1.05rem] leading-snug">{entry.term}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            <CardDescription className="text-[0.9rem] leading-relaxed">
              {entry.short}
            </CardDescription>
            <span className="inline-flex items-center gap-1 text-[0.8rem] font-semibold text-brand opacity-0 transition-opacity group-hover:opacity-100">
              Read article
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </CardContent>
        </Card>
      </Link>
    </li>
  );
}
