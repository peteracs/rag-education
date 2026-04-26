'use client';

import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import type * as React from 'react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { getGlossaryEntry } from '@/lib/glossary';
import { cn } from '@/lib/utils';

type TermProps = {
  /** Glossary slug, e.g. "embeddings", "chunking". Unknown slugs render plainly. */
  slug: string;
  /** Optional render override — defaults to the glossary `term`. */
  children?: React.ReactNode;
  className?: string;
};

/** Shared popover body. Used by both `Term` and `TermTooltip`. */
function TermPopoverBody({
  entry,
  short,
  href,
}: {
  entry: NonNullable<ReturnType<typeof getGlossaryEntry>>;
  short: string;
  href: string;
}) {
  return (
    <div>
      <p className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-brand">
        {entry.term}
      </p>
      <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-popover-foreground">{short}</p>
      <Link
        href={href}
        className={cn(
          'mt-2.5 inline-flex items-center gap-1 rounded-md text-[0.75rem] font-medium text-brand',
          'underline underline-offset-2 decoration-brand/40 decoration-dotted',
          'transition-colors duration-150 hover:decoration-brand hover:text-brand',
          'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50',
        )}
      >
        Read full article
        <ArrowUpRight aria-hidden="true" className="size-3" />
      </Link>
    </div>
  );
}

/**
 * Wrap a piece of jargon with a hover/focus tooltip plus a link to the full
 * knowledge-base entry. No-op fallback if the slug is not in the glossary
 * (so typos don't crash the page).
 */
export function Term({ slug, children, className }: TermProps) {
  const entry = getGlossaryEntry(slug);
  if (!entry) {
    return <span className={className}>{children ?? slug}</span>;
  }
  const label = children ?? entry.term;
  const short = entry.short;
  const href = `/kb/${entry.slug}`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link
          href={href}
          className={cn(
            'inline font-medium text-foreground underline decoration-dotted decoration-brand/60 underline-offset-[0.22em]',
            'transition-colors duration-150 hover:text-brand hover:decoration-brand',
            'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:rounded-sm',
            className,
          )}
        >
          {label}
        </Link>
      </TooltipTrigger>
      <TooltipContent side="top" align="center">
        <TermPopoverBody entry={entry} short={short} href={href} />
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Link-free variant of {@link Term} — for use inside another `<a>` (e.g. a
 * card-wrapping link or a TOC anchor) where a nested `<a>` would be invalid.
 * Trigger is a `<span>`, popover renders in a portal.
 */
export function TermTooltip({ slug, children, className }: TermProps) {
  const entry = getGlossaryEntry(slug);
  if (!entry) {
    return <span className={className}>{children ?? slug}</span>;
  }
  const label = children ?? entry.term;
  const short = entry.short;
  const href = `/kb/${entry.slug}`;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'underline decoration-dotted decoration-brand/60 underline-offset-[0.22em]',
            'transition-colors duration-150 hover:decoration-brand',
            className,
          )}
        >
          {label}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" align="center">
        <TermPopoverBody entry={entry} short={short} href={href} />
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Patterns that auto-tooltip inside free-text via {@link TermText}.
 *
 * Order matters for disambiguation: longer / more-specific patterns
 * appear earlier so they win on overlap. Each regex is compiled with the
 * `g` flag at runtime — don't set it here.
 *
 * Patterns are tuned to RAG/LlamaIndex prose. Avoid generic words that
 * would cause false positives in normal English ("data", "model"…).
 */
/**
 * JARGON_PATTERNS resolves to one of these 15 article slugs:
 *   rag, llm, llamaindex,
 *   data-loaders, nodes, chunking, embeddings, vector-store, indexing,
 *   retrieval, rerankers,
 *   query-engine, prompting,
 *   evaluation, production
 *
 * Aliases (e.g. "BM25" → retrieval, "tokens" → embeddings) are deliberate:
 * each main article has a dedicated section that covers the alias, so the
 * tooltip lands the reader in the right place.
 */
const JARGON_PATTERNS: Array<{ re: RegExp; slug: string }> = [
  // Multi-word patterns first (longer matches win on overlap)
  { re: /\bRetrieval[-\s]Augmented Generation\b/i, slug: 'rag' },
  { re: /\bvector (?:store|database|db|index)s?\b/i, slug: 'vector-store' },
  { re: /\bsimilarity searches?\b/i, slug: 'vector-store' },
  { re: /\bdense retrievals?\b/i, slug: 'retrieval' },
  { re: /\bsparse retrievals?\b/i, slug: 'retrieval' },
  { re: /\bhybrid (?:search|retrieval)\b/i, slug: 'retrieval' },
  { re: /\bquery engines?\b/i, slug: 'query-engine' },
  { re: /\bchat engines?\b/i, slug: 'query-engine' },
  { re: /\bnode postprocessors?\b/i, slug: 'rerankers' },
  { re: /\bresponse synthesi[sz]ers?\b/i, slug: 'query-engine' },
  { re: /\bSimpleDirectoryReader\b/, slug: 'data-loaders' },
  { re: /\bVectorStoreIndex\b/, slug: 'indexing' },
  { re: /\bSentenceSplitter\b/, slug: 'chunking' },
  { re: /\bdata loaders?\b/i, slug: 'data-loaders' },
  { re: /\bsemantic chunking\b/i, slug: 'chunking' },
  { re: /\b(?:context windows?|context length)\b/i, slug: 'llm' },
  { re: /\bsystem prompts?\b/i, slug: 'prompting' },
  { re: /\bprompt engineerings?\b/i, slug: 'prompting' },
  { re: /\bquery transformations?\b/i, slug: 'query-engine' },
  { re: /\bHyDE\b/, slug: 'query-engine' },
  { re: /\bsub[-\s]?question querying\b/i, slug: 'query-engine' },
  { re: /\bevaluation harnesses?\b/i, slug: 'evaluation' },
  { re: /\bground truth\b/i, slug: 'evaluation' },
  { re: /\bgolden datasets?\b/i, slug: 'evaluation' },
  { re: /\bcontext precision\b/i, slug: 'evaluation' },
  { re: /\bfaithfulness\b/i, slug: 'evaluation' },
  { re: /\banswer relevance\b/i, slug: 'evaluation' },
  { re: /\bRAGAS\b/, slug: 'evaluation' },

  // Single-word / proper-noun patterns
  { re: /\bLlamaIndex\b/, slug: 'llamaindex' },
  { re: /\bLangChain\b/, slug: 'llamaindex' },
  { re: /\bRAGs?\b/, slug: 'rag' },
  { re: /\bLLMs?\b/, slug: 'llm' },
  { re: /\bembeddings?\b/i, slug: 'embeddings' },
  { re: /\bchunkings?\b/i, slug: 'chunking' },
  { re: /\bchunks?\b/i, slug: 'chunking' },
  { re: /\btokens?\b/i, slug: 'embeddings' },
  { re: /\btokeni[sz]ations?\b/i, slug: 'embeddings' },
  { re: /\bretrievers?\b/i, slug: 'retrieval' },
  { re: /\brerankers?\b/i, slug: 'rerankers' },
  { re: /\brerankings?\b/i, slug: 'rerankers' },
  { re: /\bBM25\b/, slug: 'retrieval' },
  { re: /\bFAISS\b/, slug: 'vector-store' },
  { re: /\bChroma\b/, slug: 'vector-store' },
  { re: /\bQdrant\b/, slug: 'vector-store' },
  { re: /\bWeaviate\b/, slug: 'vector-store' },
  { re: /\bPinecone\b/, slug: 'vector-store' },
  { re: /\bnodes?\b/i, slug: 'nodes' },
  { re: /\bdocuments?\b/i, slug: 'nodes' },
  { re: /\bobservability\b/i, slug: 'production' },
  { re: /\btracings?\b/i, slug: 'production' },
  { re: /\bguardrails?\b/i, slug: 'production' },
  { re: /\bhallucinations?\b/i, slug: 'evaluation' },
];

type Match = { start: number; end: number; slug: string; text: string };

function findMatches(text: string): Match[] {
  const all: Match[] = [];
  for (const { re, slug } of JARGON_PATTERNS) {
    const flags = re.flags.includes('i') ? 'gi' : 'g';
    const g = new RegExp(re.source, flags);
    let m = g.exec(text);
    while (m !== null) {
      all.push({ start: m.index, end: m.index + m[0].length, slug, text: m[0] });
      m = g.exec(text);
    }
  }
  all.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const kept: Match[] = [];
  let prevEnd = 0;
  for (const m of all) {
    if (m.start >= prevEnd) {
      kept.push(m);
      prevEnd = m.end;
    }
  }
  return kept;
}

/** Inline-HTML allowlist parsed inside the string before applying tooltips. */
const INLINE_TAG_RE =
  /<(strong|em|code)>([\s\S]*?)<\/\1>|<a\s+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;

type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'tag'; tag: 'strong' | 'em' | 'code'; inner: string }
  | { kind: 'link'; href: string; inner: string };

function tokenize(s: string): Segment[] {
  const segs: Segment[] = [];
  const re = new RegExp(INLINE_TAG_RE.source, 'g');
  let last = 0;
  let m = re.exec(s);
  while (m !== null) {
    if (m.index > last) segs.push({ kind: 'text', text: s.slice(last, m.index) });
    if (m[1]) {
      segs.push({ kind: 'tag', tag: m[1] as 'strong' | 'em' | 'code', inner: m[2] ?? '' });
    } else if (m[3] !== undefined) {
      segs.push({ kind: 'link', href: m[3], inner: m[4] ?? '' });
    }
    last = re.lastIndex;
    m = re.exec(s);
  }
  if (last < s.length) segs.push({ kind: 'text', text: s.slice(last) });
  return segs;
}

function renderTextWithJargon(
  text: string,
  keyPrefix: string,
  excludeSlug?: string,
): React.ReactNode[] {
  const matches = findMatches(text);
  if (matches.length === 0) return text.length === 0 ? [] : [text];
  const out: React.ReactNode[] = [];
  let pos = 0;
  for (const m of matches) {
    if (pos < m.start) out.push(text.slice(pos, m.start));
    if (excludeSlug && m.slug === excludeSlug) {
      out.push(m.text);
    } else {
      out.push(
        <Term key={`${keyPrefix}-${m.slug}-${m.start}-${m.end}`} slug={m.slug}>
          {m.text}
        </Term>,
      );
    }
    pos = m.end;
  }
  if (pos < text.length) out.push(text.slice(pos));
  return out;
}

const INLINE_LINK_CLASSES =
  'font-medium text-foreground underline decoration-dotted decoration-brand/60 underline-offset-[0.22em] transition-colors duration-150 hover:text-brand hover:decoration-brand';

/**
 * Render a string with three transparent enhancements:
 *   1. Auto-tooltips every known jargon term (see {@link JARGON_PATTERNS}).
 *   2. Honours an inline-HTML allowlist: <strong>, <em>, <code>, <a href>.
 *   3. Tooltips still apply inside tag bodies.
 *
 * `excludeSlug` suppresses tooltips whose slug matches the given value — use it
 * on a glossary entry page so the entry's own term doesn't render a self-link.
 */
export function TermText({ children, excludeSlug }: { children: string; excludeSlug?: string }) {
  if (!children) return null;
  const segments = tokenize(children);

  const first = segments[0];
  if (segments.length === 1 && first && first.kind === 'text') {
    const nodes = renderTextWithJargon(children, 'tt', excludeSlug);
    if (nodes.length === 0) return <>{children}</>;
    return <>{nodes}</>;
  }

  const nodes: React.ReactNode[] = [];
  segments.forEach((seg, i) => {
    if (seg.kind === 'text') {
      for (const n of renderTextWithJargon(seg.text, `t${i}`, excludeSlug)) nodes.push(n);
      return;
    }
    if (seg.kind === 'tag') {
      const innerNodes = renderTextWithJargon(seg.inner, `i${i}`, excludeSlug);
      if (seg.tag === 'strong') {
        nodes.push(
          // biome-ignore lint/suspicious/noArrayIndexKey: stable positional segments produced by a pure tokenizer.
          <strong key={`strong-${i}`} className="font-semibold text-foreground">
            {innerNodes}
          </strong>,
        );
      } else if (seg.tag === 'code') {
        nodes.push(
          <code
            // biome-ignore lint/suspicious/noArrayIndexKey: stable positional segments.
            key={`code-${i}`}
            className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground"
          >
            {innerNodes}
          </code>,
        );
      } else {
        nodes.push(
          // biome-ignore lint/suspicious/noArrayIndexKey: stable positional segments.
          <em key={`em-${i}`}>{innerNodes}</em>,
        );
      }
      return;
    }
    const innerNodes = renderTextWithJargon(seg.inner, `l${i}`, excludeSlug);
    const isInternal = seg.href.startsWith('/');
    if (isInternal) {
      nodes.push(
        // biome-ignore lint/suspicious/noArrayIndexKey: stable positional segments.
        <Link key={`a-${i}`} href={seg.href} className={INLINE_LINK_CLASSES}>
          {innerNodes}
        </Link>,
      );
    } else {
      nodes.push(
        <a
          // biome-ignore lint/suspicious/noArrayIndexKey: stable positional segments.
          key={`a-${i}`}
          href={seg.href}
          target="_blank"
          rel="noreferrer noopener"
          className={INLINE_LINK_CLASSES}
        >
          {innerNodes}
        </a>,
      );
    }
  });

  return <>{nodes}</>;
}
