"""Command-line entrypoint for the RAG demo.

Usage::

    py -m rag_demo.cli ingest
    py -m rag_demo.cli ask "What does the spec say about chunk overlap?"
    py -m rag_demo.cli eval

Each subcommand prints enough internal state (retrieval scores, source
filenames, the response object) that you can audit every stage of the
pipeline without diving into the framework.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from rag_demo.eval import DEFAULT_GOLDEN_PATH, load_golden, render_summary, run_eval
from rag_demo.pipeline import PipelineConfig, ingest, load_query_engine


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="rag_demo",
        description="A minimal end-to-end RAG pipeline built on LlamaIndex.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("ingest", help="Read ./data/, chunk + embed, persist ./storage/.")

    p_ask = sub.add_parser("ask", help="Ask a question against the persisted index.")
    p_ask.add_argument("question", help="The natural-language question to answer.")
    p_ask.add_argument(
        "--top-k",
        type=int,
        default=None,
        help="Override the configured top-k for retrieval.",
    )

    p_eval = sub.add_parser("eval", help="Run the bundled golden set and print hit-rate.")
    p_eval.add_argument(
        "--golden",
        type=Path,
        default=DEFAULT_GOLDEN_PATH,
        help=f"Path to the golden YAML (default: {DEFAULT_GOLDEN_PATH}).",
    )

    return parser


def _print_mode(config: PipelineConfig) -> None:
    if config.use_openai:
        sys.stderr.write(
            f"[mode] hosted: embed={config.openai_embed_model}  "
            f"llm={config.openai_llm_model}\n"
        )
    else:
        sys.stderr.write(
            f"[mode] local fallback: embed={config.local_embed_model}  llm=<retrieval-only>\n"
            "       set OPENAI_API_KEY in .env to enable synthesis.\n"
        )


def cmd_ingest(_args: argparse.Namespace) -> int:
    config = PipelineConfig.from_env()
    _print_mode(config)
    index = ingest(config)
    n_nodes = len(index.docstore.docs)
    print(f"\nIndexed {n_nodes} nodes -> {config.storage_dir}")
    return 0


def cmd_ask(args: argparse.Namespace) -> int:
    config = PipelineConfig.from_env()
    if args.top_k is not None:
        config.top_k = args.top_k
    _print_mode(config)

    engine = load_query_engine(config)
    response = engine.query(args.question)

    print("Answer:")
    answer = str(response).strip()
    print(answer if answer else "<retrieval-only mode — see sources below>")

    print("\nSources:")
    for node in response.source_nodes:
        score = f"{node.score:.3f}" if node.score is not None else "  -  "
        name = node.metadata.get("file_name") or node.metadata.get("file_path", "<unknown>")
        snippet = node.get_content().strip().replace("\n", " ")
        snippet = (snippet[:120] + "...") if len(snippet) > 120 else snippet
        print(f"  [{score}] {name}")
        print(f"          {snippet}")
    return 0


def cmd_eval(args: argparse.Namespace) -> int:
    config = PipelineConfig.from_env()
    _print_mode(config)
    items = load_golden(args.golden)
    if not items:
        print(f"No golden items found in {args.golden}.")
        return 1
    summary = run_eval(items, config)
    print(render_summary(summary))
    return 0 if summary.hit_rate >= 0.5 else 2


def main(argv: list[str] | None = None) -> int:
    parser = _build_parser()
    args = parser.parse_args(argv)

    handlers = {"ingest": cmd_ingest, "ask": cmd_ask, "eval": cmd_eval}
    return handlers[args.command](args)


if __name__ == "__main__":
    raise SystemExit(main())
