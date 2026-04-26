import { ArrowRight, BookOpen, ChevronRight, Clock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { groupGlossaryByCategory, listGlossaryEntries } from '@/lib/glossary';
import { kbCategoryStyles, kbIconFor } from '@/lib/kb';
import { type ArticleBlock, estimateReadingMinutes, parseArticleBlocks } from '@/lib/kb-blocks';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Curriculum — full RAG learning path',
  description:
    'A linear, beginning-to-end curriculum: 15 articles across foundations, indexing, retrieval, generation, evaluation, and production.',
};

export default function CurriculumPage() {
  const all = listGlossaryEntries();
  const grouped = groupGlossaryByCategory();
  const categories = [
    'foundations',
    'indexing',
    'retrieval',
    'generation',
    'evaluation',
    'production',
  ] as const;
  const totalMinutes = all.reduce((sum, e) => sum + estimateReadingMinutes(e.body), 0);

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
            Curriculum
          </span>
          <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
            A linear path through the RAG stack.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
            {all.length} articles, ordered to read top-to-bottom. About {totalMinutes} minutes of
            focused reading covers every layer of the pipeline — from "what is an LLM" to "what does
            production observability look like".
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" variant="brand">
              <Link href={`/kb/${all[0]?.slug ?? 'rag'}`}>
                Begin at article 01
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/examples">
                <BookOpen className="size-4" />
                Pair it with the runnable example
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="space-y-12">
          {categories.map((cat, catIdx) => {
            const entries = grouped[cat];
            if (entries.length === 0) return null;
            const meta = kbCategoryStyles[cat];
            const Icon = meta.icon;
            return (
              <div key={cat} className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
                <div className="lg:sticky lg:top-24 lg:self-start">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn('grid size-10 place-items-center rounded-lg border', meta.chip)}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground">
                      Stage {catIdx + 1}
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                    {meta.label}
                  </h2>
                  <p className="mt-1 text-[0.95rem] font-medium text-foreground">{meta.intent}</p>
                  <p className="mt-2 text-[0.9rem] leading-relaxed text-muted-foreground">
                    {meta.description}
                  </p>
                </div>

                <div className="space-y-3">
                  {entries.map((entry) => {
                    const Icon2 = kbIconFor(entry);
                    const blocks = parseArticleBlocks(entry.body);
                    const headings = blocks.filter(
                      (b): b is Extract<ArticleBlock, { kind: 'heading' }> =>
                        b.kind === 'heading' && b.level === 2,
                    );
                    return (
                      <Card
                        key={entry.slug}
                        className="group transition-[border-color,box-shadow] hover:border-brand/40 hover:shadow-md"
                      >
                        <CardHeader className="space-y-2 pb-3">
                          <div className="flex items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className={cn(
                                  'grid size-8 place-items-center rounded-md border',
                                  meta.chip,
                                )}
                              >
                                <Icon2 className="size-4" />
                              </span>
                              <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
                                Article {String(entry.order).padStart(2, '0')}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-[0.75rem] text-muted-foreground">
                              <Clock className="size-3.5" />
                              {estimateReadingMinutes(entry.body)} min
                            </span>
                          </div>
                          <CardTitle className="text-xl">
                            <Link
                              href={`/kb/${entry.slug}`}
                              className="transition-colors group-hover:text-brand"
                            >
                              {entry.term}
                            </Link>
                          </CardTitle>
                          <CardDescription className="text-[0.95rem] leading-relaxed">
                            {entry.short}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3 pb-5">
                          {headings.length > 0 ? (
                            <ul className="flex flex-wrap gap-1.5">
                              {headings.map((h) => (
                                <li key={h.id}>
                                  <Link
                                    href={`/kb/${entry.slug}#${h.id}`}
                                    className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[0.75rem] text-muted-foreground transition-colors hover:border-brand/40 hover:text-foreground"
                                  >
                                    <ChevronRight className="size-3" />
                                    {h.text}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          <Link
                            href={`/kb/${entry.slug}`}
                            className="inline-flex items-center gap-1 self-start text-[0.85rem] font-semibold text-brand transition-colors hover:text-foreground"
                          >
                            Read article
                            <ArrowRight className="size-3.5" />
                          </Link>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
