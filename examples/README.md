# `examples/` — runnable end-to-end RAG

A self-contained Python project that pairs with the **RAG Education** site.
It ingests a small bundled corpus, builds a persistable LlamaIndex, and
exposes a CLI for ingesting, asking, and evaluating — so each article in the
curriculum has something concrete to point at.

## Layout

```text
examples/
├── data/                 # five short markdown docs + a fake SaaS contract
├── eval/qa.yaml          # golden questions/answers for the eval harness
├── rag_demo/
│   ├── pipeline.py       # the five RAG stages, wired up
│   ├── cli.py            # `ingest` / `ask` / `eval` subcommands
│   └── eval.py           # hit-rate@k harness
├── tests/test_smoke.py   # ingest + one query, end-to-end
├── requirements.txt
└── .env.example          # copy to .env and fill in keys
```

## Quick start

```bash
cd examples
py -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env       # edit OPENAI_API_KEY (optional)

py -m rag_demo.cli ingest
py -m rag_demo.cli ask "What does the spec say about chunk overlap?"
py -m rag_demo.cli eval
```

## Modes

The pipeline auto-selects between two modes based on whether `OPENAI_API_KEY`
is set in `.env`:

- **Hosted mode** (`OPENAI_API_KEY` set) — uses `text-embedding-3-small` for
  embeddings and `gpt-4o-mini` for synthesis. Best out-of-the-box quality.
- **Local mode** (no key) — uses the
  [`BAAI/bge-small-en-v1.5`](https://huggingface.co/BAAI/bge-small-en-v1.5)
  sentence-transformer for embeddings and runs the query engine in
  retrieval-only mode (returns the top-k matching chunks instead of a
  synthesized answer). Good for poking the retriever without a key.

You can switch between them just by editing `.env` and re-running `ingest`.

## Use it from your own code

```python
from rag_demo.pipeline import build_query_engine

engine = build_query_engine()
response = engine.query("What is the cancellation policy?")
print(response)
for source in response.source_nodes:
    print(f"  [{source.score:.3f}] {source.metadata.get('file_name')}")
```

## How it maps onto the curriculum

| Stage          | Article                    | File                         |
| -------------- | -------------------------- | ---------------------------- |
| Load           | `kb/data-loaders`          | `pipeline.py` `ingest()`     |
| Chunk          | `kb/chunking`              | `pipeline.py` `_configure_settings` |
| Embed          | `kb/embeddings`            | `pipeline.py` `_configure_settings` |
| Index + store  | `kb/indexing`, `kb/vector-store` | `pipeline.py` `ingest()` |
| Retrieve       | `kb/retrieval`             | `pipeline.py` `load_query_engine` |
| Synthesize     | `kb/query-engine`          | `pipeline.py` `load_query_engine` |
| Evaluate       | `kb/evaluation`            | `eval.py` + `eval/qa.yaml`   |

## Running the smoke test

```bash
py -m unittest tests.test_smoke
```

The test is skipped automatically if you have no API key *and* haven't opted
into a HuggingFace download (set `RAG_DEMO_ALLOW_LOCAL_DOWNLOAD=1`).
