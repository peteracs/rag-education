# RAG Education

An internal knowledge base that teaches Retrieval-Augmented Generation (RAG)
end-to-end. The website mirrors the UX of `usaceg-web`'s **Tudastar** but
strips out everything we do not need for an internal docs site (i18n,
billing, database, auth) so it stays a static-first Next.js 16 app.

It ships alongside a runnable Python project — [`./examples`](./examples) —
that demonstrates each curriculum article on a small bundled corpus using
LlamaIndex.

## What's in the repo

```text
.
├── app/                # Next.js App Router pages
│   ├── page.tsx        # landing page (hero + paths + library + pipeline)
│   ├── kb/             # knowledge base index + dynamic article page
│   ├── curriculum/     # full linear curriculum view
│   └── examples/       # docs page describing the Python project below
├── components/
│   ├── kb/             # kb-specific (article body, code block, hero, paths, library)
│   ├── marketing/      # nav, footer, brand
│   └── ui/             # shadcn-style primitives + Term tooltip
├── lib/
│   ├── glossary.ts     # all 15 articles (term, short, body, related, order)
│   ├── kb.ts           # categories, icons, learning paths
│   ├── kb-blocks.ts    # paragraph -> structured block parser
│   └── utils.ts
├── examples/           # runnable Python + LlamaIndex demo (see its README)
└── _reference/         # LlamaIndex source we read for grounding (gitignored)
```

## Tech stack

- **Next.js 16.2** (App Router, `typedRoutes`, static-first)
- **React 19**
- **Tailwind CSS v4** (single `globals.css`, OKLCH design tokens)
- **shadcn-style Radix primitives** (`button`, `card`, `accordion`, `tooltip`, ...)
- **Biome v2** for lint + format
- **TypeScript strict** with `noUncheckedIndexedAccess`

No database, no i18n, no auth. Everything is statically renderable.

## Local development

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Other commands:

```bash
pnpm typecheck    # tsc --noEmit
pnpm build        # next build (verifies everything compiles)
pnpm lint         # biome check .
pnpm lint:fix     # biome check --write .
pnpm format       # biome format --write .
```

## Editing content

All article content lives in [`lib/glossary.ts`](./lib/glossary.ts). Each
entry is a `GlossaryEntry`:

```ts
{
  slug: 'chunking',
  term: 'Chunking',
  category: 'indexing',
  short: 'Splitting documents into Node-sized pieces...',
  body: [
    '## Why we chunk',
    'A vector store stores fixed-size vectors...',
    '> info: Most embedding models cap input at 512 tokens...',
    '```python\nfrom llama_index.core.node_parser import SentenceSplitter...\n```',
  ],
  related: ['embeddings', 'indexing', 'nodes'],
  order: 5,
}
```

The body is parsed by [`lib/kb-blocks.ts`](./lib/kb-blocks.ts) into
paragraphs, headings, code blocks, and callouts. Supported markers:

- `## Heading` → H2 with anchor and TOC entry
- `### Heading` → H3 with anchor and TOC entry
- `> info:`, `> warning:`, `> critical:`, `> success:`, `> stat:` → callouts
- `- foo`, `1. foo` → enumeration
- ` ```lang\n…code…\n``` ` → syntax-highlighted code (python, ts, bash)
- `[[chart:id]]` → reserved for future inline charts

## The Python demo

See [`examples/README.md`](./examples/README.md). Quick start:

```bash
cd examples
py -m venv .venv && .venv\Scripts\activate    # Windows
pip install -r requirements.txt
cp .env.example .env                          # optional: add OPENAI_API_KEY
py -m rag_demo.cli ingest
py -m rag_demo.cli ask "What does the spec say about chunk overlap?"
py -m rag_demo.cli eval
```

The pipeline runs in **hosted mode** when `OPENAI_API_KEY` is set, and falls
back to a fully **local mode** (HuggingFace embeddings, retrieval-only) when
it isn't — so you can poke the retriever without any keys.

## Reference: LlamaIndex source

The full LlamaIndex source tree is downloaded into `_reference/llama_index/`
(gitignored) and used as a grounding reference when authoring articles.
Re-fetch with:

```bash
curl -L https://github.com/run-llama/llama_index/archive/refs/heads/main.tar.gz \
  -o _reference/llama_index.tar.gz
tar -xzf _reference/llama_index.tar.gz -C _reference/
mv _reference/llama_index-main _reference/llama_index
```
