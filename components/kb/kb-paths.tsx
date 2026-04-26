import { ArrowRight, Clock, GraduationCap, Users } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getGlossaryEntry } from '@/lib/glossary';
import { KB_PATHS } from '@/lib/kb';

export function KbPaths() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="mb-10 flex flex-col gap-3">
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
          <GraduationCap className="size-3.5" /> Learning paths
        </span>
        <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
          Three paths through the same material.
        </h2>
        <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground">
          Pick the one that matches where you are. Each path orders the articles into a focused
          read; you can also jump straight to any topic from the library below.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {KB_PATHS.map((path) => (
          <Card
            key={path.id}
            className="group flex flex-col transition-shadow duration-200 hover:shadow-md"
          >
            <CardHeader className="space-y-3">
              <div className="flex items-center justify-between text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                <span>
                  Path {path.id === 'beginner' ? '01' : path.id === 'practitioner' ? '02' : '03'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-brand">
                  <Clock className="size-3.5" /> {path.duration}
                </span>
              </div>
              <CardTitle className="text-2xl leading-tight">{path.title}</CardTitle>
              <p className="inline-flex items-center gap-1.5 text-[0.8rem] text-muted-foreground">
                <Users className="size-3.5 shrink-0" /> {path.audience}
              </p>
              <CardDescription className="text-[0.95rem] leading-relaxed">
                {path.summary}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col">
              <ol className="mb-6 flex-1 space-y-2">
                {path.steps.map((step, i) => {
                  const entry = getGlossaryEntry(step.slug);
                  return (
                    <li key={step.slug}>
                      <Link
                        href={`/kb/${step.slug}`}
                        className="group/item flex items-start gap-3 rounded-md border border-transparent bg-muted/40 px-3 py-2.5 text-sm transition-colors hover:border-brand/40 hover:bg-brand/5"
                      >
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand/15 font-mono text-[0.7rem] font-semibold text-brand">
                          {i + 1}
                        </span>
                        <span className="flex-1">
                          <span className="block font-medium text-foreground">{step.title}</span>
                          {entry ? (
                            <span className="mt-0.5 block line-clamp-1 text-[0.8125rem] text-muted-foreground">
                              {entry.short}
                            </span>
                          ) : null}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ol>
              <Link
                href={`/kb/${path.steps[0]?.slug ?? 'rag'}`}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand transition-colors hover:text-foreground"
              >
                Begin this path
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
