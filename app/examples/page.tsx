import { ArrowRight, ExternalLink, FileCode, FolderTree, TerminalSquare } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CodeBlock } from '@/components/kb/code-block';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Runnable examples — end-to-end RAG with LlamaIndex',
  description:
    'A self-contained Python project that demonstrates the full RAG pipeline against a small bundled corpus, with one CLI per stage so you can poke each layer.',
};

const SETUP = `# 1. Set up the env (one-time)
cd examples
py -m venv .venv
source .venv/Scripts/activate    # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt

# 2. Configure your provider keys
cp .env.example .env             # then edit OPENAI_API_KEY=...

# 3. Build the index, then ask a question
py -m rag_demo.cli ingest        # loads ./data/, chunks + embeds, persists ./storage/
py -m rag_demo.cli ask "What does the spec say about chunk overlap?"

# Bonus: evaluate retrieval against the bundled golden set
py -m rag_demo.cli eval`;

const ASK = `from rag_demo.pipeline import build_query_engine

engine = build_query_engine()
response = engine.query("What is the cancellation policy?")
print(response)

for source in response.source_nodes:
    print(f"  [{source.score:.3f}] {source.metadata.get('file_name')}")
# caption: Same five-line API as the docs — the heavy lifting lives in pipeline.py.`;

export default function ExamplesPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6 sm:pt-16 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand">
            Runnable example
          </span>
          <h1 className="mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
            A complete RAG pipeline in one folder.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.85em]">
              ./examples
            </code>{' '}
            is a self-contained Python project that ingests a small bundled corpus, builds a
            persistable LlamaIndex, and exposes a CLI for ingest, ask, and evaluation. Each article
            in the curriculum links to the matching file here.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg" variant="brand">
              <Link href="/kb/rag">
                Read the curriculum first
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a
                href="https://docs.llamaindex.ai/en/stable/getting_started/starter_example/"
                target="_blank"
                rel="noreferrer noopener"
              >
                Compare with the LlamaIndex starter
                <ExternalLink className="size-4" />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="space-y-2">
              <span className="grid size-9 place-items-center rounded-md bg-brand/10 text-brand">
                <FolderTree className="size-4" />
              </span>
              <CardTitle className="text-[1.05rem]">One folder, three modules</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-[0.9rem] leading-relaxed">
                <code className="font-mono text-[0.85em]">pipeline.py</code> wires the components,{' '}
                <code className="font-mono text-[0.85em]">cli.py</code> exposes them, and{' '}
                <code className="font-mono text-[0.85em]">eval.py</code> runs the golden set.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="space-y-2">
              <span className="grid size-9 place-items-center rounded-md bg-brand/10 text-brand">
                <FileCode className="size-4" />
              </span>
              <CardTitle className="text-[1.05rem]">Bundled mini-corpus</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-[0.9rem] leading-relaxed">
                <code className="font-mono text-[0.85em]">./data/</code> ships with markdown docs
                and a fake SaaS contract so you can run the demo without bringing your own data —
                and a golden eval set in{' '}
                <code className="font-mono text-[0.85em]">./eval/qa.yaml</code>.
              </CardDescription>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="space-y-2">
              <span className="grid size-9 place-items-center rounded-md bg-brand/10 text-brand">
                <TerminalSquare className="size-4" />
              </span>
              <CardTitle className="text-[1.05rem]">Inspect every layer</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-[0.9rem] leading-relaxed">
                The CLI prints retrieval scores, the rerank order, the synthesized prompt, and the
                answer — so you can see exactly which Node fed which token.
              </CardDescription>
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Quick start</h2>
        <p className="mt-2 text-muted-foreground">
          From the workspace root, on Windows or any POSIX shell:
        </p>
        <div className="mt-4">
          <CodeBlock lang="bash" code={SETUP} />
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          Use it from your own script
        </h2>
        <p className="mt-2 text-muted-foreground">
          The pipeline is exposed as a single function so you can import it from notebooks or tests
          without going through the CLI.
        </p>
        <div className="mt-4">
          <CodeBlock lang="python" code={ASK} />
        </div>
      </section>
    </>
  );
}
