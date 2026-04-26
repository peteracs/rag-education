import { ArrowRight, BookOpen, Code2, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const STATS = [
  { value: '15', label: 'In-depth articles' },
  { value: '5', label: 'RAG stages covered' },
  { value: '1', label: 'Runnable Python pipeline' },
] as const;

export function KbHero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-mesh" aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-grid opacity-[0.5]" aria-hidden="true" />

      <div className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-16 lg:px-8 lg:pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
            <Sparkles className="size-3.5" /> Internal RAG curriculum
          </span>

          <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
            Retrieval-Augmented Generation, <span className="text-gradient-brand">end-to-end</span>,
            for engineers.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
            A complete, opinionated walk through the RAG stack: chunking, embeddings, vector stores,
            retrievers, rerankers, query engines, evaluation and production. Grounded in{' '}
            <Link href="/kb/llamaindex" className="font-medium text-brand hover:underline">
              LlamaIndex
            </Link>
            , with code snippets and a runnable Python pipeline at every step.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" variant="brand">
              <Link href="/kb/rag">
                Start with “What is RAG?”
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/curriculum">
                <BookOpen className="size-4" />
                See the full curriculum
              </Link>
            </Button>
            <Button asChild size="lg" variant="ghost">
              <Link href="/examples">
                <Code2 className="size-4" />
                Runnable examples
              </Link>
            </Button>
          </div>

          <dl className="mx-auto mt-10 grid max-w-2xl grid-cols-3 gap-4 border-t border-border/60 pt-8">
            {STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {stat.label}
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-foreground sm:text-3xl">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
