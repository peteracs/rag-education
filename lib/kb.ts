import {
  BarChart3,
  Boxes,
  Brain,
  Database,
  FileSearch,
  Filter,
  Gauge,
  Layers,
  Library,
  Lightbulb,
  type LucideIcon,
  MessageSquareText,
  Network,
  Search,
  Server,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { GlossaryCategory, GlossaryEntry } from './glossary';

/**
 * Per-slug icon used by the library card and the dynamic /kb/[slug] page.
 *
 * Every glossary slug should have an explicit entry here; `kbIconFor` falls
 * back to the category icon below if a mapping is missing, so new entries
 * degrade gracefully rather than crashing.
 */
const KB_SLUG_ICONS: Record<string, LucideIcon> = {
  // Foundations
  rag: Brain,
  llm: Sparkles,
  llamaindex: Boxes,
  // Indexing
  'data-loaders': Library,
  nodes: Layers,
  chunking: FileSearch,
  embeddings: Network,
  'vector-store': Database,
  indexing: Server,
  // Retrieval
  retrieval: Search,
  rerankers: Filter,
  // Generation
  'query-engine': MessageSquareText,
  prompting: Wand2,
  // Evaluation
  evaluation: Gauge,
  // Production
  production: BarChart3,
};

/** Category metadata: icon, chip styling, and accent colour. */
export const kbCategoryStyles: Record<
  GlossaryCategory,
  {
    label: string;
    description: string;
    icon: LucideIcon;
    chip: string;
    accent: string;
    /** A short verb tense for the section header — "Learn the…" / "Build the…". */
    intent: string;
  }
> = {
  // Six categories, six rag-market-2026 hues:
  //   foundations → electric blue (brand)
  //   indexing    → cyan
  //   retrieval   → violet
  //   generation  → amber
  //   evaluation  → emerald (success token)
  //   production  → coral (destructive-ish hue, but with calmer chroma)
  // Chips bake in a darker-L text colour so labels stay readable on the
  // near-white tint. Backgrounds sit at ~10% alpha — one notch louder than
  // article callouts because category chips need to win against dense lists.
  foundations: {
    label: 'Foundations',
    description: 'The mental models and core abstractions that everything else builds on.',
    icon: Lightbulb,
    chip: 'bg-brand/10 text-brand border-brand/25',
    accent: 'text-brand',
    intent: 'Build the mental model.',
  },
  indexing: {
    label: 'Indexing',
    description: 'Loading data, chunking it, embedding it, and writing it to a vector store.',
    icon: Database,
    chip: 'bg-[oklch(0.65_0.13_200_/_0.12)] text-[oklch(0.42_0.13_200)] border-[oklch(0.65_0.13_200_/_0.3)] dark:text-[oklch(0.78_0.13_200)]',
    accent: 'text-[oklch(0.42_0.13_200)] dark:text-[oklch(0.78_0.13_200)]',
    intent: 'Build the index.',
  },
  retrieval: {
    label: 'Retrieval',
    description: 'Dense, sparse, and hybrid retrieval, plus rerankers that close the gap.',
    icon: Search,
    chip: 'bg-[oklch(0.6_0.22_295_/_0.1)] text-[oklch(0.42_0.22_295)] border-[oklch(0.6_0.22_295_/_0.3)] dark:text-[oklch(0.78_0.18_295)]',
    accent: 'text-[oklch(0.42_0.22_295)] dark:text-[oklch(0.78_0.18_295)]',
    intent: 'Find the right chunks.',
  },
  generation: {
    label: 'Generation',
    description: 'Query engines, response synthesis, prompting, and structured output.',
    icon: MessageSquareText,
    chip: 'bg-[oklch(0.78_0.13_75_/_0.15)] text-[oklch(0.45_0.13_65)] border-[oklch(0.78_0.13_75_/_0.4)] dark:text-[oklch(0.82_0.13_75)]',
    accent: 'text-[oklch(0.45_0.13_65)] dark:text-[oklch(0.82_0.13_75)]',
    intent: 'Compose the answer.',
  },
  evaluation: {
    label: 'Evaluation',
    description: 'Golden datasets, retrieval and faithfulness metrics, regression discipline.',
    icon: Gauge,
    chip: 'bg-success/10 text-success border-success/25',
    accent: 'text-success',
    intent: 'Measure what you ship.',
  },
  production: {
    label: 'Production',
    description: 'Observability, caching, cost control, prompt-injection defenses, and ops.',
    icon: BarChart3,
    chip: 'bg-[oklch(0.65_0.2_18_/_0.1)] text-[oklch(0.5_0.2_18)] border-[oklch(0.65_0.2_18_/_0.3)] dark:text-[oklch(0.78_0.18_18)]',
    accent: 'text-[oklch(0.5_0.2_18)] dark:text-[oklch(0.78_0.18_18)]',
    intent: 'Ship it without paging anyone.',
  },
};

/** Resolve the icon for a glossary entry. Falls back to the category icon. */
export function kbIconFor(entry: Pick<GlossaryEntry, 'slug' | 'category'>): LucideIcon {
  return KB_SLUG_ICONS[entry.slug] ?? kbCategoryStyles[entry.category].icon;
}

/** Stable filter keys for the library toolbar. */
export const KB_FILTERS = [
  'all',
  'foundations',
  'indexing',
  'retrieval',
  'generation',
  'evaluation',
  'production',
] as const;

export type KbFilter = (typeof KB_FILTERS)[number];

export const KB_FILTER_LABELS: Record<KbFilter, string> = {
  all: 'All',
  foundations: 'Foundations',
  indexing: 'Indexing',
  retrieval: 'Retrieval',
  generation: 'Generation',
  evaluation: 'Evaluation',
  production: 'Production',
};

/** A predefined three-step learning path surfaced on the landing page. */
export type KbPath = {
  id: 'beginner' | 'practitioner' | 'production';
  title: string;
  summary: string;
  duration: string;
  audience: string;
  steps: Array<{ slug: string; title: string }>;
};

export const KB_PATHS: KbPath[] = [
  {
    id: 'beginner',
    title: 'New to RAG',
    summary:
      'Build a clean mental model in an afternoon: what RAG is, why LLMs need it, and how the LlamaIndex abstractions map to a working pipeline.',
    duration: '~45 min read',
    audience: 'Engineers fluent in Python who have never shipped RAG.',
    steps: [
      { slug: 'rag', title: 'What is RAG?' },
      { slug: 'llm', title: 'LLMs, tokens, and the context window' },
      { slug: 'llamaindex', title: 'The LlamaIndex framework' },
      { slug: 'data-loaders', title: 'Loading source data' },
    ],
  },
  {
    id: 'practitioner',
    title: 'Build a real pipeline',
    summary:
      'Go from "five-line demo" to "useful answers on real data": chunking choices, embedding models, vector stores, hybrid retrieval, and reranking.',
    duration: '~90 min read',
    audience: 'You can run the demo. Now you need it to be good.',
    steps: [
      { slug: 'nodes', title: 'Documents and Nodes' },
      { slug: 'chunking', title: 'Chunking strategies' },
      { slug: 'embeddings', title: 'Embeddings, in detail' },
      { slug: 'vector-store', title: 'Vector stores compared' },
      { slug: 'indexing', title: 'Building the index' },
      { slug: 'retrieval', title: 'Retrievers — dense, sparse, hybrid' },
      { slug: 'rerankers', title: 'Rerankers and postprocessors' },
    ],
  },
  {
    id: 'production',
    title: 'Ship it without paging',
    summary:
      'Make the system answer well, prove it answers well, and keep it answering well: query engines, prompts, evaluation, and the production checklist.',
    duration: '~60 min read',
    audience: 'You have a pipeline. Now it needs to survive real users.',
    steps: [
      { slug: 'query-engine', title: 'Query engines and synthesis' },
      { slug: 'prompting', title: 'Prompting for RAG' },
      { slug: 'evaluation', title: 'Evaluation discipline' },
      { slug: 'production', title: 'Production checklist' },
    ],
  },
];
