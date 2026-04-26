import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Database,
  HelpCircle,
  Info,
  Lightbulb,
  ListChecks,
  ShieldAlert,
  Sigma,
  Sparkles,
  Target,
} from 'lucide-react';
import { TermText } from '@/components/ui/term';
import { type ArticleBlock, type CalloutVariant, parseArticleBlocks } from '@/lib/kb-blocks';
import { cn } from '@/lib/utils';
import { CodeBlock } from './code-block';

type Props = {
  paragraphs: readonly string[];
  /** When provided, the term's own slug never tooltips on its own page. */
  excludeSlug?: string;
};

/**
 * Render an article body. Pure server component — the parser is pure and the
 * rendered nodes are server-renderable. Inline jargon tooltips come from
 * <TermText/>, which is a Client Component but tree-shakes its `use client`
 * boundary at the leaf level.
 */
export function KbArticleBody({ paragraphs, excludeSlug }: Props) {
  const blocks = parseArticleBlocks(paragraphs);
  return (
    <div className="prose-kb space-y-6">
      {blocks.map((block, i) => (
        <BlockRenderer
          // biome-ignore lint/suspicious/noArrayIndexKey: blocks are produced in deterministic order from a stable input array.
          key={`${block.kind}-${i}`}
          block={block}
          excludeSlug={excludeSlug}
        />
      ))}
    </div>
  );
}

function BlockRenderer({ block, excludeSlug }: { block: ArticleBlock; excludeSlug?: string }) {
  switch (block.kind) {
    case 'paragraph':
      return (
        <p className="text-[1.0625rem] leading-[1.75] text-foreground/90">
          <TermText excludeSlug={excludeSlug}>{block.text}</TermText>
        </p>
      );
    case 'heading':
      return block.level === 2 ? (
        <h2
          id={block.id}
          className="mt-12 scroll-mt-24 border-l-4 border-brand pl-4 text-2xl font-semibold leading-tight tracking-tight text-foreground"
        >
          {block.text}
        </h2>
      ) : (
        <h3
          id={block.id}
          className="mt-8 scroll-mt-24 text-xl font-semibold tracking-tight text-foreground"
        >
          {block.text}
        </h3>
      );
    case 'code':
      return (
        <CodeBlock id={block.id} lang={block.lang} code={block.code} caption={block.caption} />
      );
    case 'fact':
      return (
        <Fact id={block.id} label={block.label}>
          <TermText excludeSlug={excludeSlug}>{block.body}</TermText>
        </Fact>
      );
    case 'callout':
      return (
        <Callout id={block.id} label={block.label} variant={block.variant}>
          <TermText excludeSlug={excludeSlug}>{block.body}</TermText>
        </Callout>
      );
    case 'enum':
      return (
        <EnumBlock
          id={block.id}
          label={block.label}
          variant={block.variant ?? 'info'}
          intro={block.intro}
          items={block.items}
          boxed={block.boxed}
          excludeSlug={excludeSlug}
        />
      );
    case 'analogy':
      return (
        <Analogy id={block.id} title={block.title}>
          <TermText excludeSlug={excludeSlug}>{block.body}</TermText>
        </Analogy>
      );
    case 'pipeline':
      return <Pipeline id={block.id} caption={block.caption} steps={block.steps} />;
    case 'compare':
      return <Compare id={block.id} title={block.title} header={block.header} rows={block.rows} />;
    case 'tldr':
      return (
        <Tldr id={block.id} title={block.title} bullets={block.bullets} excludeSlug={excludeSlug} />
      );
    case 'stats':
      return <Stats id={block.id} caption={block.caption} tiles={block.tiles} />;
    case 'steps':
      return (
        <Steps
          id={block.id}
          caption={block.caption}
          items={block.items}
          excludeSlug={excludeSlug}
        />
      );
    case 'faq':
      return (
        <Faq id={block.id} title={block.title} items={block.items} excludeSlug={excludeSlug} />
      );
    case 'specimen':
      return <Specimen id={block.id} title={block.title} rows={block.rows} />;
    case 'chart':
      // Charts are intentionally a no-op for this internal RAG site — the
      // renderer keeps the case so authors can reserve space without breaking
      // the build, and we surface the chart id as a small placeholder.
      return (
        <aside
          id={block.id}
          className="rounded-lg border border-dashed border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground"
        >
          <p>
            <span className="font-mono text-xs">[chart:{block.chartId}]</span> — chart slot
            reserved.
          </p>
        </aside>
      );
  }
}

// Callout palettes lean on the rag-market-2026 atlas tokens (cyan, brand,
// violet, amber, emerald, coral) but keep the visual volume at the
// Tudastar-quiet level: ~5% alpha tint, ~30% border, saturated label/icon.
// The result reads like flowing prose, not a wall of coloured chips.
const VARIANT_STYLES: Record<
  CalloutVariant,
  {
    container: string;
    label: string;
    iconWrap: string;
    icon: LucideIcon;
  }
> = {
  note: {
    container: 'border-border bg-muted/40',
    label: 'text-muted-foreground',
    iconWrap: 'text-muted-foreground',
    icon: Info,
  },
  info: {
    container: 'border-accent-cyan/30 bg-accent-cyan/[0.06]',
    label: 'text-accent-cyan',
    iconWrap: 'text-accent-cyan',
    icon: Lightbulb,
  },
  success: {
    container: 'border-success/30 bg-success/[0.06]',
    label: 'text-success',
    iconWrap: 'text-success',
    icon: CheckCircle2,
  },
  warning: {
    container: 'border-accent-amber/40 bg-accent-amber/[0.07]',
    label: 'text-accent-amber',
    iconWrap: 'text-accent-amber',
    icon: AlertTriangle,
  },
  critical: {
    container: 'border-destructive/30 bg-destructive/[0.06]',
    label: 'text-destructive',
    iconWrap: 'text-destructive',
    icon: ShieldAlert,
  },
  stat: {
    container: 'border-accent-2/30 bg-gradient-to-br from-accent-2/10 to-accent-2/[0.04]',
    label: 'text-accent-2',
    iconWrap: 'text-accent-2',
    icon: Sigma,
  },
};

function Fact({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  const cleanLabel = label.replace(/[.?:]+$/, '');
  return (
    <section id={id} className="scroll-mt-24 space-y-2">
      <p className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
        {cleanLabel}
      </p>
      <p className="text-[1.0625rem] leading-[1.75] text-foreground/90">{children}</p>
    </section>
  );
}

function Callout({
  id,
  label,
  variant,
  children,
}: {
  id: string;
  label: string;
  variant: CalloutVariant;
  children: React.ReactNode;
}) {
  const v = VARIANT_STYLES[variant];
  const Icon = v.icon;
  const cleanLabel = label.replace(/[?:]+$/, '');
  return (
    <aside
      id={id}
      className={cn(
        'scroll-mt-24 rounded-2xl border px-5 py-4 shadow-xs sm:px-6 sm:py-5',
        v.container,
      )}
    >
      <header className="mb-2 flex items-center gap-2.5">
        <span
          className={cn(
            'grid size-7 shrink-0 place-items-center rounded-lg bg-background/70 ring-1 ring-inset ring-border/60',
            v.iconWrap,
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <p
          className={cn(
            'font-mono text-[0.72rem] font-semibold uppercase tracking-[0.12em]',
            v.label,
          )}
        >
          {cleanLabel}
        </p>
      </header>
      <div className="text-[1.0125rem] leading-[1.75] text-foreground/90">{children}</div>
    </aside>
  );
}

function EnumBlock({
  id,
  label,
  variant,
  intro,
  items,
  boxed,
  excludeSlug,
}: {
  id?: string;
  label?: string;
  variant: CalloutVariant;
  intro?: string;
  items: ReadonlyArray<{ marker: string; text: string }>;
  boxed: boolean;
  excludeSlug?: string;
}) {
  const v = VARIANT_STYLES[variant];
  const Icon = v.icon;
  const isAlpha = items[0] ? /^[a-z]$/.test(items[0].marker) : false;
  const cleanLabel = label?.replace(/[?:.]+$/, '') ?? '';

  if (boxed) {
    return (
      <aside
        id={id}
        className={cn(
          'scroll-mt-24 space-y-3 rounded-2xl border px-5 py-4 shadow-xs sm:px-6 sm:py-5',
          v.container,
        )}
      >
        {label ? (
          <header className="mb-1 flex items-center gap-2.5">
            <span
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-lg bg-background/70 ring-1 ring-inset ring-border/60',
                v.iconWrap,
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <p
              className={cn(
                'font-mono text-[0.72rem] font-semibold uppercase tracking-[0.12em]',
                v.label,
              )}
            >
              {cleanLabel}
            </p>
          </header>
        ) : null}
        {intro ? (
          <p className="text-[1.0125rem] leading-[1.75] text-foreground/90">
            <TermText excludeSlug={excludeSlug}>{intro}</TermText>
          </p>
        ) : null}
        <ol className="space-y-2.5 pl-1">
          {items.map((item) => (
            <li key={item.marker} className="flex items-start gap-3">
              <span
                className={cn(
                  'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-background/70 ring-1 ring-inset ring-border/60 font-mono text-[0.7rem] font-semibold',
                  v.label,
                )}
              >
                {isAlpha ? item.marker.toUpperCase() : item.marker}
              </span>
              <span className="text-[1.0125rem] leading-[1.75] text-foreground/90">
                <TermText excludeSlug={excludeSlug}>{item.text}</TermText>
              </span>
            </li>
          ))}
        </ol>
      </aside>
    );
  }

  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      {label ? (
        <p className="font-mono text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
          {cleanLabel}
        </p>
      ) : null}
      {intro ? (
        <p className="text-[1.0625rem] leading-[1.75] text-foreground/90">
          <TermText excludeSlug={excludeSlug}>{intro}</TermText>
        </p>
      ) : null}
      <ol className="space-y-2.5 pl-1">
        {items.map((item) => (
          <li key={item.marker} className="flex items-start gap-3">
            <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand/10 font-mono text-[0.7rem] font-semibold text-brand">
              {isAlpha ? item.marker.toUpperCase() : item.marker}
            </span>
            <span className="text-[1.0625rem] leading-[1.75] text-foreground/90">
              <TermText excludeSlug={excludeSlug}>{item.text}</TermText>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ─── Analogy ─────────────────────────────────────────────────────────────
 * Friendly "Think of it like…" card. Soft cyan→violet gradient panel that
 * sits at the top of a section, leading with a plain-English mental model
 * before any formal definition.
 */
function Analogy({
  id,
  title,
  children,
}: {
  id: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <aside
      id={id}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-accent-cyan/25 bg-linear-to-br from-accent-cyan/8 via-brand/5 to-accent-2/8 p-6 shadow-xs sm:p-7"
    >
      <header className="mb-3 flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-background/80 text-accent-cyan ring-1 ring-inset ring-border/60">
          <Sparkles className="size-4" aria-hidden="true" />
        </span>
        <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-accent-cyan">
          Think of it like
        </p>
      </header>
      {title ? (
        <h3 className="mb-2 text-pretty font-semibold text-[1.35rem] leading-tight tracking-tight text-foreground">
          {title}
        </h3>
      ) : null}
      <p className="text-pretty text-[1.0625rem] leading-[1.7] text-foreground/90">{children}</p>
    </aside>
  );
}

/* ─── Pipeline ────────────────────────────────────────────────────────────
 * Horizontal flow of labelled boxes with arrows between them. On narrow
 * viewports it stacks vertically with chevron-down separators. On wide
 * viewports it lays out as a wrapping flex row: each step is bundled with
 * its trailing arrow as one flex item so wrap points never orphan an arrow
 * at the start of a row. A flex-basis + max-width on each bundle keeps
 * cards readable (no mid-word wraps like "Top- / k") even when there are
 * 6–8 steps in a single pipeline.
 */
function Pipeline({
  id,
  caption,
  steps,
}: {
  id: string;
  caption?: string;
  steps: ReadonlyArray<{ name: string; detail?: string }>;
}) {
  const stepStyles = [
    { dot: 'bg-brand', card: 'border-brand/25 bg-brand/[0.05]' },
    { dot: 'bg-accent-cyan', card: 'border-accent-cyan/25 bg-accent-cyan/[0.05]' },
    { dot: 'bg-accent-2', card: 'border-accent-2/25 bg-accent-2/[0.05]' },
    { dot: 'bg-accent-amber', card: 'border-accent-amber/30 bg-accent-amber/[0.06]' },
    { dot: 'bg-success', card: 'border-success/25 bg-success/[0.05]' },
    { dot: 'bg-destructive', card: 'border-destructive/25 bg-destructive/[0.05]' },
  ] as const;

  return (
    <figure id={id} className="not-prose my-6 scroll-mt-24">
      <ol className="flex flex-col gap-1 md:flex-row md:flex-wrap md:items-stretch md:gap-x-0 md:gap-y-2">
        {steps.map((step, i) => {
          const style = stepStyles[i % stepStyles.length];
          if (!style) return null;
          const isLast = i === steps.length - 1;
          return (
            <li
              key={step.name}
              className={cn(
                'flex min-w-0 flex-col items-stretch',
                'md:flex-row md:items-center',
                'md:flex-[1_1_10.5rem] md:max-w-60',
              )}
            >
              <div
                className={cn(
                  'flex w-full flex-1 flex-col gap-1 rounded-xl border bg-card px-3.5 py-2.5 shadow-xs',
                  style.card,
                )}
              >
                <span className="flex items-baseline gap-2">
                  <span
                    className={cn('mt-1.5 size-2 shrink-0 rounded-full', style.dot)}
                    aria-hidden
                  />
                  <span className="text-balance wrap-break-word font-semibold text-[0.95rem] leading-snug text-foreground">
                    {step.name}
                  </span>
                </span>
                {step.detail ? (
                  <span className="text-pretty wrap-break-word pl-4 text-[0.8rem] leading-snug text-muted-foreground">
                    {step.detail}
                  </span>
                ) : null}
              </div>
              {!isLast ? (
                <span
                  aria-hidden
                  className="flex shrink-0 items-center justify-center py-0.5 text-muted-foreground/70 md:py-0 md:px-1"
                >
                  <ChevronDown className="size-4 md:hidden" />
                  <ArrowRight className="hidden size-4 md:block" />
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      {caption ? (
        <figcaption className="mt-3 text-center text-[0.8rem] italic text-muted-foreground">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/* ─── Tldr ────────────────────────────────────────────────────────────────
 * "Key takeaways" card. Brand-tinted bordered box with a short bullet list.
 * Use it at the END of a section or article to leave the reader with a
 * portable summary. Each bullet renders with a brand check icon.
 */
function Tldr({
  id,
  title,
  bullets,
  excludeSlug,
}: {
  id: string;
  title?: string;
  bullets: readonly string[];
  excludeSlug?: string;
}) {
  return (
    <aside
      id={id}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-brand/30 bg-linear-to-br from-brand/[0.07] via-brand-muted/40 to-accent-2/[0.06] p-6 shadow-xs sm:p-7"
    >
      <header className="mb-3 flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-background/80 text-brand ring-1 ring-inset ring-border/60">
          <Target className="size-4" aria-hidden="true" />
        </span>
        <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-brand">
          {title ?? 'Key takeaways'}
        </p>
      </header>
      <ul className="space-y-2">
        {bullets.map((b) => (
          <li key={b} className="flex items-start gap-2.5">
            <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
              <Check className="size-3" aria-hidden="true" />
            </span>
            <span className="text-pretty text-[1rem] leading-[1.7] text-foreground/90">
              <TermText excludeSlug={excludeSlug}>{b}</TermText>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

/* ─── Stats ───────────────────────────────────────────────────────────────
 * Horizontal strip of "big number" tiles. Tile colors cycle through the
 * rag-market-2026 atlas (cyan → brand → violet → amber → emerald) so the
 * strip feels like an infographic, not a table of figures.
 */
function Stats({
  id,
  caption,
  tiles,
}: {
  id: string;
  caption?: string;
  tiles: ReadonlyArray<{ value: string; label: string; sublabel?: string }>;
}) {
  const tileStyles = [
    { ring: 'ring-accent-cyan/30', value: 'text-accent-cyan', dot: 'bg-accent-cyan' },
    { ring: 'ring-brand/30', value: 'text-brand', dot: 'bg-brand' },
    { ring: 'ring-accent-2/30', value: 'text-accent-2', dot: 'bg-accent-2' },
    { ring: 'ring-accent-amber/40', value: 'text-accent-amber', dot: 'bg-accent-amber' },
    { ring: 'ring-success/30', value: 'text-success', dot: 'bg-success' },
    { ring: 'ring-destructive/30', value: 'text-destructive', dot: 'bg-destructive' },
  ] as const;

  return (
    <figure id={id} className="not-prose my-6 scroll-mt-24">
      <div
        className={cn(
          'grid gap-2.5',
          tiles.length === 2 && 'grid-cols-2',
          tiles.length === 3 && 'grid-cols-1 sm:grid-cols-3',
          tiles.length >= 4 && 'grid-cols-2 sm:grid-cols-4',
        )}
      >
        {tiles.map((t, i) => {
          const s = tileStyles[i % tileStyles.length];
          if (!s) return null;
          return (
            <div
              key={`${t.value}-${t.label}`}
              className={cn(
                'flex flex-col gap-1.5 rounded-2xl border border-border/70 bg-card/90 px-4 py-4 shadow-xs ring-1 ring-inset',
                s.ring,
              )}
            >
              <span className={cn('block font-mono text-2xl font-bold leading-none', s.value)}>
                {t.value}
              </span>
              <span className="block text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-foreground">
                {t.label}
              </span>
              {t.sublabel ? (
                <span className="mt-0.5 block text-[0.78rem] leading-snug text-muted-foreground">
                  {t.sublabel}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      {caption ? (
        <figcaption className="mt-3 text-center text-[0.8rem] italic text-muted-foreground">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

/* ─── Steps ───────────────────────────────────────────────────────────────
 * Vertical numbered tutorial cards. Richer than the inline (1)(2)(3) enum:
 * each step gets its own card with a bold title and prose body, joined by
 * a thin connector line so the reader can tell at a glance "this is a
 * walkthrough, not a list".
 */
function Steps({
  id,
  caption,
  items,
  excludeSlug,
}: {
  id: string;
  caption?: string;
  items: ReadonlyArray<{ title: string; body: string }>;
  excludeSlug?: string;
}) {
  return (
    <figure id={id} className="not-prose my-6 scroll-mt-24">
      {caption ? (
        <figcaption className="mb-3 flex items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand ring-1 ring-inset ring-brand/30">
            <ListChecks className="size-4" aria-hidden="true" />
          </span>
          <span className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-brand">
            {caption}
          </span>
        </figcaption>
      ) : null}
      <ol className="relative space-y-3">
        {items.map((item, i) => (
          <li
            key={item.title}
            className="relative flex items-start gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3.5 shadow-xs sm:px-5 sm:py-4"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand/10 font-mono text-sm font-bold text-brand">
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-[1rem] leading-snug text-foreground">
                {item.title}
              </span>
              <span className="mt-1.5 block text-[0.95rem] leading-[1.65] text-foreground/85">
                <TermText excludeSlug={excludeSlug}>{item.body}</TermText>
              </span>
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/* ─── Faq ─────────────────────────────────────────────────────────────────
 * Q&A cards at the END of an article. Plain stacked cards (no JS / no
 * accordion) — the goal is to make the page printable and crawlable, not
 * to hide content behind clicks. Each Q is a card header with a question
 * mark icon; each A is the card body.
 */
function Faq({
  id,
  title,
  items,
  excludeSlug,
}: {
  id: string;
  title?: string;
  items: ReadonlyArray<{ question: string; answer: string }>;
  excludeSlug?: string;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      <header className="flex items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent-2/10 text-accent-2 ring-1 ring-inset ring-accent-2/30">
          <HelpCircle className="size-4" aria-hidden="true" />
        </span>
        <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-accent-2">
          {title ?? 'Common questions'}
        </p>
      </header>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li
            key={item.question}
            className="rounded-2xl border border-border/70 bg-card px-5 py-4 shadow-xs"
          >
            <p className="font-semibold text-[0.98rem] leading-snug text-foreground">
              {item.question}
            </p>
            <p className="mt-1.5 text-[0.95rem] leading-[1.7] text-foreground/85">
              <TermText excludeSlug={excludeSlug}>{item.answer}</TermText>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ─── Compare ─────────────────────────────────────────────────────────────
 * Side-by-side comparison rendered as a real <table>. The first row of the
 * data is the header; the rest are body rows. The first cell of each body
 * row is treated as the row label and gets its own column tint.
 */
function Compare({
  id,
  title,
  header,
  rows,
}: {
  id: string;
  title?: string;
  header: readonly string[];
  rows: ReadonlyArray<readonly string[]>;
}) {
  return (
    <figure id={id} className="not-prose my-6 scroll-mt-24">
      {title ? (
        <figcaption className="mb-2 font-mono text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-accent-2">
          {title}
        </figcaption>
      ) : null}
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <table className="w-full text-left text-[0.95rem]">
          <thead>
            <tr className="bg-muted/60">
              {header.map((cell, i) => (
                <th
                  // biome-ignore lint/suspicious/noArrayIndexKey: header cells render in deterministic source order.
                  key={`h-${i}`}
                  className={cn(
                    'border-b border-border px-4 py-2.5 font-semibold text-[0.82rem] uppercase tracking-[0.08em] text-muted-foreground',
                    i === 0 && 'w-[28%]',
                  )}
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr
                // biome-ignore lint/suspicious/noArrayIndexKey: rows render in deterministic source order.
                key={`r-${ri}`}
                className={cn(ri % 2 === 1 && 'bg-muted/30')}
              >
                {row.map((cell, ci) => (
                  <td
                    // biome-ignore lint/suspicious/noArrayIndexKey: cells render in deterministic source order.
                    key={`c-${ri}-${ci}`}
                    className={cn(
                      'border-b border-border/60 px-4 py-2.5 align-top leading-relaxed',
                      ci === 0 ? 'font-medium text-foreground' : 'text-foreground/85',
                      ri === rows.length - 1 && 'border-b-0',
                    )}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

/* ─── Specimen ────────────────────────────────────────────────────────────
 * "Data inspector" panel — shows what an artifact ACTUALLY looks like at a
 * given pipeline stage (the raw chunk text, the actual float vector, the
 * on-disk index row, the prompt the LLM sees, the cited answer it returns).
 *
 * Rendered as a mono `<dl>` so authors can paste real JSON, code, vectors,
 * multiline chunks, etc. The right-hand `<pre>` preserves whitespace and
 * line breaks; the optional hint line under the value explains what the
 * reader is looking at ("1536 floats, ~6 KB on disk").
 */
function Specimen({
  id,
  title,
  rows,
}: {
  id: string;
  title?: string;
  rows: ReadonlyArray<{ label: string; value: string; hint?: string }>;
}) {
  return (
    <figure id={id} className="not-prose my-6 scroll-mt-24">
      {title ? (
        <figcaption className="mb-2 flex items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-accent-cyan/10 text-accent-cyan ring-1 ring-inset ring-accent-cyan/30">
            <Database className="size-4" aria-hidden="true" />
          </span>
          <span className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-accent-cyan">
            {title}
          </span>
        </figcaption>
      ) : null}
      <dl className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        {rows.map((row, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: rows render in deterministic source order.
            key={`${row.label}-${i}`}
            className={cn(
              'grid grid-cols-1 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)]',
              i < rows.length - 1 && 'border-b border-border/60',
            )}
          >
            <dt className="min-w-0 wrap-break-word bg-muted/40 px-4 py-3 font-mono text-[0.74rem] font-semibold uppercase leading-snug tracking-[0.06em] text-foreground/70 sm:border-r sm:border-border/60">
              {row.label}
            </dt>
            <dd className="min-w-0 px-4 py-3">
              <pre className="whitespace-pre-wrap wrap-break-word font-mono text-[0.85rem] leading-[1.6] text-foreground">
                {row.value}
              </pre>
              {row.hint ? (
                <p className="mt-2 text-[0.78rem] italic leading-snug text-muted-foreground">
                  {row.hint}
                </p>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  );
}
