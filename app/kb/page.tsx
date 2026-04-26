import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { KbLibrary } from '@/components/kb/kb-library';
import { Button } from '@/components/ui/button';

export const metadata: Metadata = {
  title: 'Knowledge Base — every RAG article',
  description:
    'The full RAG curriculum, organised by stage: foundations, indexing, retrieval, generation, evaluation, production.',
};

export default function KbIndexPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-4 sm:px-6 sm:pt-16 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
            Knowledge base
          </span>
          <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
            Every RAG article, one place.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
            Filter by stage or search the full text. Articles link back to LlamaIndex source and
            forward to the runnable Python pipeline.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" variant="brand">
              <Link href="/kb/rag">
                Read top-to-bottom
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/curriculum">See the curriculum</Link>
            </Button>
          </div>
        </div>
      </section>
      <KbLibrary />
    </>
  );
}
