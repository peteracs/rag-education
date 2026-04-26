import Link from 'next/link';
import { BrandMark, Wordmark } from './brand-mark';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border/60 bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:gap-12 lg:px-8">
        <div className="lg:col-span-2">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="RAG Education">
            <BrandMark />
            <Wordmark />
          </Link>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
            An internal knowledge base that teaches Retrieval-Augmented Generation end-to-end. Built
            around LlamaIndex, with a runnable Python pipeline alongside every concept.
          </p>
        </div>

        <div>
          <h3 className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Curriculum
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <FooterLink href="/kb#foundations">Foundations</FooterLink>
            <FooterLink href="/kb#indexing">Indexing</FooterLink>
            <FooterLink href="/kb#retrieval">Retrieval</FooterLink>
            <FooterLink href="/kb#generation">Generation</FooterLink>
            <FooterLink href="/kb#evaluation">Evaluation</FooterLink>
            <FooterLink href="/kb#production">Production</FooterLink>
          </ul>
        </div>

        <div>
          <h3 className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Learn more
          </h3>
          <ul className="mt-3 space-y-2 text-sm">
            <FooterExternalLink href="https://github.com/run-llama/llama_index">
              LlamaIndex on GitHub
            </FooterExternalLink>
            <FooterExternalLink href="https://docs.llamaindex.ai/">
              LlamaIndex docs
            </FooterExternalLink>
            <FooterExternalLink href="https://arxiv.org/abs/2005.11401">
              Original RAG paper
            </FooterExternalLink>
            <li>
              <Link
                href="/examples"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Runnable examples
              </Link>
            </li>
            <FooterExternalLink href="/infographics">
              2026 RAG market atlas
            </FooterExternalLink>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p>Internal teaching material — not legal or compliance advice.</p>
          <p className="font-mono text-[0.7rem]">
            Built with Next.js {16}, React {19}, Tailwind v4, and LlamaIndex.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="text-muted-foreground transition-colors hover:text-foreground">
        {children}
      </Link>
    </li>
  );
}

function FooterExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noreferrer noopener"
        className="text-muted-foreground transition-colors hover:text-foreground"
      >
        {children}
      </a>
    </li>
  );
}
