import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Code2,
  ExternalLink,
  GitBranch,
  Sparkles,
  TerminalSquare,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { KbHero } from '@/components/kb/kb-hero';
import { KbLibrary } from '@/components/kb/kb-library';
import { KbPaths } from '@/components/kb/kb-paths';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { listGlossaryEntries } from '@/lib/glossary';

export const metadata: Metadata = {
  title: 'RAG Education — End-to-end RAG for engineers',
  description:
    'A complete, opinionated walk through Retrieval-Augmented Generation: chunking, embeddings, vector stores, retrievers, query engines, evaluation and production. Grounded in LlamaIndex.',
};

const PIPELINE = [
  {
    id: 'load',
    title: 'Load',
    summary: 'Turn PDFs, web pages, code, and DBs into clean Documents with provenance.',
    icon: BookOpenCheck,
  },
  {
    id: 'index',
    title: 'Chunk · Embed · Index',
    summary: 'Split into Nodes, vectorize them, and write to a vector store.',
    icon: GitBranch,
  },
  {
    id: 'retrieve',
    title: 'Retrieve · Rerank',
    summary: 'Hybrid search returns top-k; a cross-encoder re-orders for precision.',
    icon: TerminalSquare,
  },
  {
    id: 'generate',
    title: 'Synthesize',
    summary: 'A query engine composes the prompt, calls the LLM, and cites its sources.',
    icon: Sparkles,
  },
  {
    id: 'evaluate',
    title: 'Evaluate · Ship',
    summary: 'Golden datasets, retrieval and faithfulness metrics, regression CI.',
    icon: Code2,
  },
] as const;

export default function HomePage() {
  const totalArticles = listGlossaryEntries().length;

  return (
    <>
      <KbHero />

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mb-10 flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
            The pipeline at a glance
          </span>
          <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
            Five stages, one data flow.
          </h2>
          <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
            Every RAG system, from a 30-line script to a production deployment, is the same five
            stages in the same order. Master the data flow once and the rest is detail.
          </p>
        </div>

        <ol className="grid gap-3 lg:grid-cols-5">
          {PIPELINE.map((stage, i) => {
            const Icon = stage.icon;
            return (
              <li key={stage.id} className="relative">
                <Card className="h-full">
                  <CardHeader className="space-y-2 pb-3">
                    <div className="flex items-center justify-between">
                      <span className="grid size-9 place-items-center rounded-md bg-brand/10 text-brand">
                        <Icon className="size-4" />
                      </span>
                      <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
                        Stage {i + 1}
                      </span>
                    </div>
                    <CardTitle className="text-[1.05rem] leading-snug">{stage.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-[0.9rem] leading-relaxed">
                      {stage.summary}
                    </CardDescription>
                  </CardContent>
                </Card>
                {i < PIPELINE.length - 1 ? (
                  <ArrowRight
                    aria-hidden="true"
                    className="hidden -translate-y-1/2 absolute right-[-14px] top-1/2 size-5 text-muted-foreground/60 lg:block"
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      <KbPaths />

      <KbLibrary />

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-muted/40 via-background to-background px-8 py-10 lg:flex lg:items-center lg:justify-between lg:gap-8 lg:px-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
              <BarChart3 className="size-3.5" aria-hidden="true" />
              Companion infographic
            </span>
            <h2 className="mt-4 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              The 2026 RAG market, charted.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              A visual atlas of the $11B retrieval infrastructure stack — market sizing, competitive
              segments, benchmark winners, and the build-vs-buy calculus. Self-contained, dark-mode,
              shareable.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-0">
            <Button asChild size="lg" variant="outline">
              <a href="/infographics" target="_blank" rel="noreferrer noopener">
                Open the RAG Atlas
                <ExternalLink className="ml-1 size-4" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-brand/30 bg-gradient-to-br from-brand/12 via-background to-background px-8 py-12 lg:flex lg:items-center lg:justify-between lg:gap-8 lg:px-12">
          <div className="max-w-2xl">
            <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-[2.1rem]">
              Read the curriculum, then build the pipeline.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground">
              Every article links to the relevant LlamaIndex source and a runnable Python snippet.
              The full {totalArticles}-article curriculum is free, internal, and revised whenever
              the framework releases.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-0">
            <Button asChild size="lg" variant="brand">
              <Link href="/kb/rag">
                Start at article 01
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/examples">See the runnable example</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
