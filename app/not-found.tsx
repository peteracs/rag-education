import { ArrowLeft, Compass } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60dvh] max-w-3xl flex-col items-center justify-center px-4 py-20 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-brand/10 text-brand">
        <Compass className="size-6" />
      </span>
      <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight text-foreground">
        That page is not in our knowledge base.
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-pretty text-muted-foreground">
        It might have moved, or you typed the URL by hand. The library is the safest place to land —
        every article in the curriculum is one click away.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg" variant="brand">
          <Link href="/kb">
            <ArrowLeft className="size-4" />
            Back to the library
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Home</Link>
        </Button>
      </div>
    </section>
  );
}
