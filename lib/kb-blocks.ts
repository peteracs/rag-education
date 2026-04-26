/**
 * Article-body parser for RAG knowledge-base entries.
 *
 * Every glossary entry ships as a flat list of paragraph strings (`entry.body`).
 * Authors pack a lot of structure INTO those paragraphs: short labels at the
 * start followed by a colon ("Why:", "How it works:", "Common pitfall:"),
 * code-block sentinels (```python … ```), inline enumerations
 * ("(1) … (2) … (3) …"), and chart markers ([[chart:…]]).
 *
 * This module walks those paragraphs once, detects the pattern, and emits a
 * typed block stream the renderer turns into styled React nodes. Pure TS, no
 * React, no DOM — safe in server components and unit tests.
 *
 * Design principles:
 *   - Never mutate the input strings. The renderer feeds `text` back into
 *     <TermText/> so jargon tooltips and the inline-HTML allowlist still apply.
 *   - Prefer "no detection" over "wrong detection". When a paragraph does not
 *     cleanly match one of the known patterns, emit a plain paragraph — that
 *     is always safe prose.
 */

export type CalloutVariant =
  | 'note' // neutral — metadata, defaults, signposts
  | 'info' // explanatory — comparisons, examples, intuition
  | 'success' // wins — fixes, optimizations, mitigations
  | 'warning' // pitfalls, performance issues, anti-patterns
  | 'critical' // hard failures, data leaks, hallucination risk
  | 'stat'; // numbers, math, benchmarks

export type EnumItem = {
  /** 1-based visible marker — a digit ("1", "2"…) or letter ("a", "b"…). */
  marker: string;
  /** Plain-text body of this item (still passed through <TermText/> on render). */
  text: string;
};

export type ArticleBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'heading'; id: string; level: 2 | 3; text: string }
  | { kind: 'code'; id: string; lang: string; code: string; caption?: string }
  /** A "labeled paragraph" — a short eyebrow followed by prose. No coloured
   * box; this is the default style for all `What it is.` / `Why.` / `How.`
   * patterns. Looks like documentation, not a stack of callouts. */
  | { kind: 'fact'; id: string; label: string; body: string }
  /**
   * A coloured callout. Only emitted from explicit `> variant: …` syntax in
   * the source (e.g. `> warning: bad chunk boundaries leak…`). Reserve for
   * sidebar-style asides that genuinely need to stand out.
   */
  | {
      kind: 'callout';
      id: string;
      label: string;
      variant: CalloutVariant;
      body: string;
    }
  | {
      kind: 'enum';
      id?: string;
      label?: string;
      variant?: CalloutVariant;
      intro?: string;
      items: EnumItem[];
      tail?: string;
      /** When false, render as a plain ordered list under an eyebrow. When
       * true, render inside a coloured callout box. Only explicit `> variant:`
       * syntax sets this to true. */
      boxed: boolean;
    }
  /**
   * A friendly "Think of it like…" card. Rendered as a soft gradient panel
   * with an optional bold title and a longer prose body. The intent is to
   * lead each article with a plain-English mental model BEFORE any formal
   * definition. Syntax: `> analogy: Title | Body text` (title is optional).
   */
  | { kind: 'analogy'; id: string; title?: string; body: string }
  /**
   * A horizontal pipeline diagram — labelled boxes with arrows between them.
   * Renders as a SVG-on-flexbox flow. Each step can carry a small detail
   * line under its name. Syntax:
   *   `> pipeline: Load :: PDFs, MD -> Chunk :: ~512 tok -> Embed -> Index`
   */
  | {
      kind: 'pipeline';
      id: string;
      caption?: string;
      steps: ReadonlyArray<{ name: string; detail?: string }>;
    }
  /**
   * Two- or three-column comparison table. Rendered as a real <table> with
   * a tinted header row. Syntax:
   *   `> compare(Title): Header A | Header B | Header C // row1A | row1B | row1C // row2A | row2B | row2C`
   */
  | {
      kind: 'compare';
      id: string;
      title?: string;
      header: readonly string[];
      rows: ReadonlyArray<readonly string[]>;
    }
  /**
   * "Key takeaways" card — bullet list inside a brand-tinted box. Use it at
   * the END of an article (or section) to hand the reader a few sentences
   * they can take away. Syntax:
   *   `> tldr: bullet 1 // bullet 2 // bullet 3`
   *   `> tldr(Key takeaways): …`
   */
  | {
      kind: 'tldr';
      id: string;
      title?: string;
      bullets: readonly string[];
    }
  /**
   * Horizontal strip of "big number" tiles. Each tile is `value :: label`
   * or `value :: label :: sublabel`. Tiles are separated by `//`. The
   * caption renders centred under the strip. Syntax:
   *   `> stats(Caption): 1536 :: dim :: text-embedding-3-small // 512 :: tok :: chunk default // 0.95 :: faithfulness :: prod target`
   */
  | {
      kind: 'stats';
      id: string;
      caption?: string;
      tiles: ReadonlyArray<{ value: string; label: string; sublabel?: string }>;
    }
  /**
   * Vertical numbered tutorial steps. Each step has a bold title and a
   * prose body. Syntax:
   *   `> steps(Caption): Title 1 :: body 1 // Title 2 :: body 2 // Title 3 :: body 3`
   */
  | {
      kind: 'steps';
      id: string;
      caption?: string;
      items: ReadonlyArray<{ title: string; body: string }>;
    }
  /**
   * FAQ block — alternating question / answer pairs. Always at the end of
   * an article. Q and A alternate inside the `//`-separated list. Syntax:
   *   `> faq(Common questions): Q1 // A1 // Q2 // A2`
   */
  | {
      kind: 'faq';
      id: string;
      title?: string;
      items: ReadonlyArray<{ question: string; answer: string }>;
    }
  /**
   * Data-inspector specimen — shows what an artifact ACTUALLY looks like at
   * a given pipeline stage. Each row is `label :: value [:: hint]` and rows
   * are separated by a markdown-style `\n---\n` divider so values can
   * contain literal newlines, code, and `//`. Renders as a mono `<dl>` so
   * authors can paste real chunks, JSON, vectors, prompts, log lines, etc.
   * Syntax (one paragraph string with embedded newlines):
   *   `> specimen(What a chunk looks like):\n` +
   *   `text :: "...the parties agree..." :: ~480 tok\n` +
   *   `---\n` +
   *   `metadata :: {file: "x.pdf", page: 14} :: inherited\n`
   */
  | {
      kind: 'specimen';
      id: string;
      title?: string;
      rows: ReadonlyArray<{ label: string; value: string; hint?: string }>;
    }
  | { kind: 'chart'; id: string; chartId: string };

/**
 * Parse an entry body into a block stream. Pure function; safe for server
 * components and unit tests.
 */
export function parseArticleBlocks(paragraphs: readonly string[]): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  const seenIds = new Map<string, number>();

  for (const rawParagraph of paragraphs) {
    const paragraph = rawParagraph.trim();
    if (!paragraph) continue;

    // ── Code-block sentinel
    //
    // Authors embed code blocks by wrapping a paragraph in triple backticks,
    // optional language tag on the first line, optional `// caption: …` last
    // line. The whole block is one paragraph in the source array.
    const codeMatch = paragraph.match(/^```([a-zA-Z0-9_+-]*)\n([\s\S]*?)\n?```\s*$/);
    if (codeMatch) {
      const lang = (codeMatch[1] ?? '').trim() || 'text';
      const raw = codeMatch[2] ?? '';
      // Optional caption: the LAST line, if it's a "// caption: …" line.
      let caption: string | undefined;
      let codeBody = raw;
      const lines = raw.split('\n');
      const last = lines[lines.length - 1] ?? '';
      const capMatch = last.match(/^(?:\/\/|#)\s*caption:\s*(.+)$/i);
      if (capMatch) {
        caption = capMatch[1]?.trim();
        codeBody = lines.slice(0, -1).join('\n');
      }
      blocks.push({
        kind: 'code',
        id: uniqueId(`code-${lang}`, seenIds),
        lang,
        code: codeBody.replace(/\s+$/, ''),
        caption,
      });
      continue;
    }

    // ── Heading sentinels: `## …` (h2) and `### …` (h3)
    const h2Match = paragraph.match(/^##\s+(.+)$/);
    if (h2Match) {
      const text = (h2Match[1] ?? '').trim();
      blocks.push({
        kind: 'heading',
        id: uniqueId(`h-${text}`, seenIds),
        level: 2,
        text,
      });
      continue;
    }
    const h3Match = paragraph.match(/^###\s+(.+)$/);
    if (h3Match) {
      const text = (h3Match[1] ?? '').trim();
      blocks.push({
        kind: 'heading',
        id: uniqueId(`h-${text}`, seenIds),
        level: 3,
        text,
      });
      continue;
    }

    // ── Chart sentinel: standalone `[[chart:CHART-ID]]`
    const chartMatch = paragraph.match(/^\[\[chart:([a-z0-9][a-z0-9-]{1,63})\]\]$/i);
    if (chartMatch) {
      const chartId = (chartMatch[1] ?? '').toLowerCase();
      blocks.push({
        kind: 'chart',
        id: uniqueId(`chart-${chartId}`, seenIds),
        chartId,
      });
      continue;
    }

    // ── Analogy sentinel: `> analogy: Title | Body` (title optional)
    //
    // Renders as a friendly gradient card. Use it to OPEN a section with
    // a plain-English mental model before any formal definition.
    const analogyMatch = paragraph.match(/^>\s*analogy\s*:\s*([\s\S]+)$/i);
    if (analogyMatch) {
      const raw = (analogyMatch[1] ?? '').trim();
      const pipeIdx = raw.indexOf('|');
      let title: string | undefined;
      let body = raw;
      // Treat the leading segment as a title only when it is short and
      // looks like a title (no terminal sentence punctuation in the middle).
      if (pipeIdx > 0 && pipeIdx < 120) {
        const candidate = raw.slice(0, pipeIdx).trim();
        if (candidate.length > 0 && candidate.length < 100) {
          title = candidate;
          body = raw.slice(pipeIdx + 1).trim();
        }
      }
      blocks.push({
        kind: 'analogy',
        id: uniqueId(`analogy-${title ?? 'a'}`, seenIds),
        title,
        body,
      });
      continue;
    }

    // ── Pipeline sentinel: `> pipeline: Step1 -> Step2 -> Step3`
    //
    // Each step may carry a `:: detail` suffix that renders as a smaller
    // sub-label under the step name.
    const pipelineMatch = paragraph.match(
      /^>\s*pipeline\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i,
    );
    if (pipelineMatch) {
      const caption = (pipelineMatch[1] ?? '').trim() || undefined;
      const raw = (pipelineMatch[2] ?? '').trim();
      const steps = raw
        .split(/\s*->\s*/)
        .map((step) => {
          const sepIdx = step.indexOf('::');
          if (sepIdx < 0) return { name: step.trim(), detail: undefined };
          return {
            name: step.slice(0, sepIdx).trim(),
            detail: step.slice(sepIdx + 2).trim() || undefined,
          };
        })
        .filter((s) => s.name.length > 0);
      if (steps.length >= 2) {
        blocks.push({
          kind: 'pipeline',
          id: uniqueId('pipeline', seenIds),
          caption,
          steps,
        });
        continue;
      }
    }

    // ── Compare sentinel: `> compare(Title): h1 | h2 [| h3] // r1 // r2`
    //
    // Rows are split on `//`, cells on `|`. The first row is the header.
    const compareMatch = paragraph.match(/^>\s*compare\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i);
    if (compareMatch) {
      const title = (compareMatch[1] ?? '').trim() || undefined;
      const raw = (compareMatch[2] ?? '').trim();
      const rows = raw
        .split(/\s*\/\/\s*/)
        .map((row) =>
          row
            .split('|')
            .map((c) => c.trim())
            .filter((c) => c.length > 0),
        )
        .filter((row) => row.length >= 2);
      if (rows.length >= 2) {
        const header = rows[0] ?? [];
        const body = rows.slice(1);
        blocks.push({
          kind: 'compare',
          id: uniqueId(`compare-${title ?? 'c'}`, seenIds),
          title,
          header,
          rows: body,
        });
        continue;
      }
    }

    // ── TL;DR sentinel: `> tldr: bullet1 // bullet2 // bullet3`
    //
    // Renders as a brand-tinted "Key takeaways" card. Title is optional.
    const tldrMatch = paragraph.match(/^>\s*tldr\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i);
    if (tldrMatch) {
      const title = (tldrMatch[1] ?? '').trim() || undefined;
      const raw = (tldrMatch[2] ?? '').trim();
      const bullets = raw
        .split(/\s*\/\/\s*/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (bullets.length >= 1) {
        blocks.push({
          kind: 'tldr',
          id: uniqueId(`tldr-${title ?? 't'}`, seenIds),
          title,
          bullets,
        });
        continue;
      }
    }

    // ── Stats sentinel: `> stats(Caption): val :: label [:: sublabel] // …`
    //
    // Each tile is `value :: label` or `value :: label :: sublabel`. Tiles
    // are separated by `//`. Renders as a horizontal strip of big-number
    // tiles. The caption renders centred under the strip.
    const statsMatch = paragraph.match(/^>\s*stats\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i);
    if (statsMatch) {
      const caption = (statsMatch[1] ?? '').trim() || undefined;
      const raw = (statsMatch[2] ?? '').trim();
      const tiles: Array<{ value: string; label: string; sublabel?: string }> = [];
      for (const tile of raw.split(/\s*\/\/\s*/)) {
        const parts = tile.split('::').map((p) => p.trim());
        if (parts.length < 2) continue;
        const value = parts[0] ?? '';
        const label = parts[1] ?? '';
        if (!value || !label) continue;
        const sublabel = parts[2]?.trim();
        tiles.push(sublabel ? { value, label, sublabel } : { value, label });
      }
      if (tiles.length >= 2) {
        blocks.push({
          kind: 'stats',
          id: uniqueId('stats', seenIds),
          caption,
          tiles,
        });
        continue;
      }
    }

    // ── Steps sentinel: `> steps(Caption): Title :: body // Title :: body`
    //
    // Each step is `title :: body`. Steps are separated by `//`. Renders as
    // a vertical list of numbered tutorial cards.
    const stepsMatch = paragraph.match(/^>\s*steps\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i);
    if (stepsMatch) {
      const caption = (stepsMatch[1] ?? '').trim() || undefined;
      const raw = (stepsMatch[2] ?? '').trim();
      const items = raw
        .split(/\s*\/\/\s*/)
        .map((step) => {
          const sepIdx = step.indexOf('::');
          if (sepIdx < 0) return null;
          const title = step.slice(0, sepIdx).trim();
          const body = step.slice(sepIdx + 2).trim();
          if (!title || !body) return null;
          return { title, body };
        })
        .filter((s): s is { title: string; body: string } => s !== null);
      if (items.length >= 2) {
        blocks.push({
          kind: 'steps',
          id: uniqueId(`steps-${caption ?? 's'}`, seenIds),
          caption,
          items,
        });
        continue;
      }
    }

    // ── FAQ sentinel: `> faq(Caption): Q1 // A1 // Q2 // A2`
    //
    // Q and A alternate inside the `//`-separated list. Pairs are matched
    // greedily — orphan trailing Qs are dropped to avoid mis-rendering.
    const faqMatch = paragraph.match(/^>\s*faq\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i);
    if (faqMatch) {
      const title = (faqMatch[1] ?? '').trim() || undefined;
      const raw = (faqMatch[2] ?? '').trim();
      const cells = raw
        .split(/\s*\/\/\s*/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const items: Array<{ question: string; answer: string }> = [];
      for (let i = 0; i + 1 < cells.length; i += 2) {
        const q = cells[i];
        const a = cells[i + 1];
        if (q && a) items.push({ question: q, answer: a });
      }
      if (items.length >= 1) {
        blocks.push({
          kind: 'faq',
          id: uniqueId(`faq-${title ?? 'f'}`, seenIds),
          title,
          items,
        });
        continue;
      }
    }

    // ── Specimen sentinel: `> specimen(Title):\nlabel :: value [:: hint]\n---\n…`
    //
    // The single paragraph string contains the whole specimen. Rows are
    // split on a `\n---\n` divider so values may contain embedded newlines,
    // `//`, or `||`. Inside a row, the FIRST `::` separates label from the
    // rest, and the FIRST `::` in the rest separates value from hint. Authors
    // who want a literal `::` in a value should leave the hint empty.
    const specimenMatch = paragraph.match(
      /^>\s*specimen\s*(?:\(([^)]{1,100})\))?\s*:\s*([\s\S]+)$/i,
    );
    if (specimenMatch) {
      const title = (specimenMatch[1] ?? '').trim() || undefined;
      const raw = (specimenMatch[2] ?? '').trim();
      const rowStrings = raw.split(/\r?\n---\r?\n/);
      const rows: Array<{ label: string; value: string; hint?: string }> = [];
      for (const rowStr of rowStrings) {
        const trimmed = rowStr.trim();
        if (!trimmed) continue;
        const i1 = trimmed.indexOf('::');
        if (i1 < 0) continue;
        const label = trimmed.slice(0, i1).trim();
        const rest = trimmed.slice(i1 + 2).trimStart();
        if (!label) continue;
        const i2 = rest.indexOf('::');
        if (i2 < 0) {
          const value = rest.trimEnd();
          if (!value) continue;
          rows.push({ label, value });
        } else {
          const value = rest.slice(0, i2).trim();
          const hint = rest.slice(i2 + 2).trim() || undefined;
          if (!value) continue;
          rows.push(hint ? { label, value, hint } : { label, value });
        }
      }
      if (rows.length >= 1) {
        blocks.push({
          kind: 'specimen',
          id: uniqueId(`spec-${title ?? 's'}`, seenIds),
          title,
          rows,
        });
        continue;
      }
    }

    // ── Explicit callout sentinel: `> variant: body`
    //
    // This is the ONLY way to produce a coloured callout box. Plain labeled
    // paragraphs (`What it is. …`) below render as eyebrow + paragraph so
    // long-form articles read like docs, not like a stack of chips.
    const calloutMatch = paragraph.match(
      /^>\s*(info|note|warn(?:ing)?|critical|success|stat|tip)\s*(?:\(([^)]{1,80})\))?\s*:\s*([\s\S]+)$/i,
    );
    if (calloutMatch) {
      const variant = normalizeExplicitVariant(calloutMatch[1] ?? 'note');
      const customLabel = (calloutMatch[2] ?? '').trim();
      const body = (calloutMatch[3] ?? '').trim();
      const label = customLabel || defaultLabelFor(variant);
      const enumerated = detectEnumeration(body);
      if (enumerated) {
        blocks.push({
          kind: 'enum',
          id: uniqueId(label, seenIds),
          label,
          variant,
          intro: enumerated.intro,
          items: enumerated.items,
          tail: enumerated.tail,
          boxed: true,
        });
      } else {
        blocks.push({
          kind: 'callout',
          id: uniqueId(label, seenIds),
          label,
          variant,
          body,
        });
      }
      continue;
    }

    const labeled = detectLabel(paragraph);
    const sourceForEnum = labeled ? labeled.rest : paragraph;
    const enumerated = detectEnumeration(sourceForEnum);

    if (labeled && enumerated) {
      blocks.push({
        kind: 'enum',
        id: uniqueId(labeled.label, seenIds),
        label: labeled.label,
        intro: enumerated.intro,
        items: enumerated.items,
        tail: enumerated.tail,
        boxed: false,
      });
      continue;
    }

    if (labeled) {
      blocks.push({
        kind: 'fact',
        id: uniqueId(labeled.label, seenIds),
        label: labeled.label,
        body: labeled.rest,
      });
      continue;
    }

    if (enumerated) {
      blocks.push({
        kind: 'enum',
        intro: enumerated.intro,
        items: enumerated.items,
        tail: enumerated.tail,
        boxed: false,
      });
      continue;
    }

    blocks.push({ kind: 'paragraph', text: paragraph });
  }

  return blocks;
}

function normalizeExplicitVariant(raw: string): CalloutVariant {
  const v = raw.toLowerCase();
  if (v === 'warn' || v === 'warning') return 'warning';
  if (v === 'tip' || v === 'info') return 'info';
  if (v === 'critical') return 'critical';
  if (v === 'success') return 'success';
  if (v === 'stat') return 'stat';
  return 'note';
}

function defaultLabelFor(variant: CalloutVariant): string {
  switch (variant) {
    case 'info':
      return 'Tip';
    case 'warning':
      return 'Heads up';
    case 'critical':
      return 'Important';
    case 'success':
      return 'Good';
    case 'stat':
      return 'By the numbers';
    default:
      return 'Note';
  }
}

// ─── Label detection ────────────────────────────────────────────────────────

function detectLabel(paragraph: string): { label: string; rest: string } | null {
  const colonMatch = paragraph.match(/^([^\n]{2,140}?)([:?])[ \t]+(?=\S)/u);
  if (colonMatch) {
    const full = colonMatch[0];
    const rawPrefix = colonMatch[1] ?? '';
    const sep = colonMatch[2];
    if (rawPrefix && isAcceptablePrefix(rawPrefix)) {
      const label = rawPrefix.trim() + (sep === '?' ? '?' : '');
      return { label, rest: paragraph.slice(full.length) };
    }
  }

  for (const known of KNOWN_FACT_LABELS) {
    if (paragraph.startsWith(known)) {
      const rest = paragraph.slice(known.length).trim();
      if (rest.length > 0) {
        return { label: known.replace(/\.$/, ''), rest };
      }
    }
  }

  return null;
}

const KNOWN_FACT_LABELS = [
  'What it is.',
  'Why it matters.',
  'How it works.',
  'The intuition.',
  'In plain English.',
  'In LlamaIndex.',
  'When to use it.',
  'When NOT to use it.',
  'The math.',
  'Common pitfalls.',
  'Rule of thumb.',
  'Worked example.',
  'Try this.',
  'In one sentence.',
  'The shape.',
];

function isAcceptablePrefix(prefix: string): boolean {
  if (/\n/.test(prefix)) return false;
  if (/[.!;][ \t]/.test(prefix)) return false;
  if (prefix.length > 90 && /^[\p{Ll}]/u.test(prefix)) return false;
  return true;
}

// ─── Enumeration detection ──────────────────────────────────────────────────

type EnumDetection = { intro?: string; items: EnumItem[]; tail?: string };

function detectEnumeration(text: string): EnumDetection | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const ENUM_RE = /(?:^|[\s—])\(([1-9][0-9]?|[a-z])\)[ \t]+(?=\S)/g;

  const rawMatches: Array<{ index: number; end: number; marker: string }> = [];
  let m: RegExpExecArray | null = ENUM_RE.exec(trimmed);
  while (m !== null) {
    const marker = m[1];
    if (marker) {
      rawMatches.push({
        index: m.index + (m[0].startsWith('(') ? 0 : 1),
        end: m.index + m[0].length,
        marker,
      });
    }
    m = ENUM_RE.exec(trimmed);
  }

  const matches = filterSequentialMarkers(rawMatches);
  if (matches.length < 2) return null;

  const first = matches[0];
  if (!first) return null;

  const before = trimmed.slice(0, first.index);
  if (before.length > 0 && !/:\s*$/.test(`${before.trimEnd()} `)) {
    const slice = trimmed.slice(Math.max(0, first.index - 240), first.index);
    if (!/:\s*(?:[^\n]{0,240})$/.test(slice)) return null;
  }

  const intro = before.replace(/[:\s—]+$/u, '').trim() || undefined;

  const items: EnumItem[] = [];
  for (let i = 0; i < matches.length; i += 1) {
    const here = matches[i];
    const next = matches[i + 1];
    if (!here) continue;
    const start = here.end;
    const end = next ? next.index : trimmed.length;
    const body = trimmed
      .slice(start, end)
      .trim()
      .replace(/[;.,\s]+$/u, '');
    items.push({ marker: here.marker, text: body });
  }

  const filteredItems = items.filter((it) => it.text.length > 0);
  if (filteredItems.length < 2) return null;

  return { intro, items: filteredItems };
}

function filterSequentialMarkers<T extends { marker: string }>(candidates: readonly T[]): T[] {
  const accepted: T[] = [];
  for (const candidate of candidates) {
    const prev = accepted[accepted.length - 1];
    if (!prev) {
      if (candidate.marker === '1' || candidate.marker === 'a') {
        accepted.push(candidate);
      }
      continue;
    }
    const expected = successorMarker(prev.marker);
    if (expected !== null && candidate.marker === expected) {
      accepted.push(candidate);
    }
  }
  return accepted;
}

function successorMarker(current: string): string | null {
  if (/^[0-9]+$/.test(current)) {
    const n = Number.parseInt(current, 10);
    if (!Number.isFinite(n) || n >= 99) return null;
    return String(n + 1);
  }
  if (/^[a-z]$/.test(current)) {
    if (current === 'z') return null;
    return String.fromCharCode(current.charCodeAt(0) + 1);
  }
  return null;
}

// ─── Label → variant classifier ────────────────────────────────────────────

const LABEL_RULES: Array<{ re: RegExp; variant: CalloutVariant }> = [
  // Critical — data leaks, hallucinations, breaking issues
  { re: /\b(hallucinat|leak|prompt injection|data poisoning)\b/i, variant: 'critical' },
  { re: /\b(security|threat|attack|exfiltrat)/i, variant: 'critical' },
  { re: /\b(breaking|breaks|crash|never)/i, variant: 'critical' },

  // Warning — pitfalls, anti-patterns, perf
  { re: /\b(pitfall|anti[-\s]pattern|gotcha|caveat)/i, variant: 'warning' },
  { re: /\b(latency|throughput|cost|expensive|slow)/i, variant: 'warning' },
  { re: /\b(common mistake|warning|caution|important)/i, variant: 'warning' },
  { re: /\b(when not to use)/i, variant: 'warning' },

  // Success — fixes, optimizations, wins
  { re: /\b(solution|fix|how to avoid|mitigat|optimi[sz])/i, variant: 'success' },
  { re: /\b(rule of thumb|best practice|recommend)/i, variant: 'success' },
  { re: /\b(when to use)/i, variant: 'success' },

  // Stat — numbers / math / benchmarks
  { re: /^(the\s+math|benchmark|numbers?)\b/i, variant: 'stat' },
  { re: /\b(worked example|example math|calc|formula)\b/i, variant: 'stat' },

  // Info — explanations, examples, comparisons
  { re: /\b(why( does| is| it matters)?|why not)\b/i, variant: 'info' },
  { re: /\b(what (is|it does|it is)|what)/i, variant: 'info' },
  { re: /\b(how (does|do|to|it works))/i, variant: 'info' },
  { re: /\b(intuition|in plain english)/i, variant: 'info' },
  { re: /\b(comparison|versus|vs\.?)/i, variant: 'info' },
  { re: /\b(example|practical|in llamaindex)/i, variant: 'info' },
  { re: /\b(structure|component|model|pattern|recipe)/i, variant: 'info' },

  // Note — defaults, status, signposts
  { re: /\b(default|baseline|status)/i, variant: 'note' },
  { re: /\b(history|background)/i, variant: 'note' },
];

export function classifyLabel(label: string): CalloutVariant {
  for (const { re, variant } of LABEL_RULES) {
    if (re.test(label)) return variant;
  }
  return 'note';
}

// ─── ID helper ──────────────────────────────────────────────────────────────

function uniqueId(source: string, seen: Map<string, number>): string {
  const base = slugify(source);
  const count = (seen.get(base) ?? 0) + 1;
  seen.set(base, count);
  return count === 1 ? base : `${base}-${count}`;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'section'
  );
}

// ─── Public helpers for the renderer ───────────────────────────────────────

export function estimateReadingMinutes(paragraphs: readonly string[]): number {
  const text = paragraphs.join(' ');
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(wordCount / 230));
}

/** TOC entries also surface analogy/pipeline/compare/etc. blocks so readers
 * can jump straight to the friendly visuals. They get their own variant tag
 * so the chip styling can pick a matching colour. */
export type JumpVariant =
  | CalloutVariant
  | 'heading'
  | 'fact'
  | 'analogy'
  | 'pipeline'
  | 'compare'
  | 'tldr'
  | 'steps'
  | 'faq'
  | 'specimen';

export function extractJumpTargets(
  blocks: readonly ArticleBlock[],
): Array<{ id: string; label: string; variant: JumpVariant }> {
  const out: Array<{ id: string; label: string; variant: JumpVariant }> = [];
  for (const b of blocks) {
    if (b.kind === 'heading' && b.level === 2) {
      out.push({ id: b.id, label: b.text, variant: 'heading' });
    } else if (b.kind === 'fact') {
      out.push({ id: b.id, label: stripTrailingPunctuation(b.label), variant: 'fact' });
    } else if (b.kind === 'callout') {
      out.push({ id: b.id, label: b.label, variant: b.variant });
    } else if (b.kind === 'enum' && b.id && b.label) {
      out.push({
        id: b.id,
        label: stripTrailingPunctuation(b.label),
        variant: b.variant ?? 'info',
      });
    } else if (b.kind === 'analogy') {
      out.push({ id: b.id, label: b.title ?? 'Analogy', variant: 'analogy' });
    } else if (b.kind === 'pipeline' && b.caption) {
      out.push({ id: b.id, label: b.caption, variant: 'pipeline' });
    } else if (b.kind === 'compare' && b.title) {
      out.push({ id: b.id, label: b.title, variant: 'compare' });
    } else if (b.kind === 'stats' && b.caption) {
      out.push({ id: b.id, label: b.caption, variant: 'stat' });
    } else if (b.kind === 'steps' && b.caption) {
      out.push({ id: b.id, label: b.caption, variant: 'steps' });
    } else if (b.kind === 'tldr') {
      out.push({ id: b.id, label: b.title ?? 'Key takeaways', variant: 'tldr' });
    } else if (b.kind === 'faq') {
      out.push({ id: b.id, label: b.title ?? 'FAQ', variant: 'faq' });
    } else if (b.kind === 'specimen' && b.title) {
      out.push({ id: b.id, label: b.title, variant: 'specimen' });
    }
  }
  return out;
}

function stripTrailingPunctuation(label: string): string {
  return label.replace(/[.?:]+$/, '').trim();
}
