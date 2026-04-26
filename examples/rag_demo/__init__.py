"""End-to-end RAG demo built on LlamaIndex.

The package is split into three small modules:

- :mod:`rag_demo.pipeline` wires up the components (loader, splitter,
  embedder, vector store, retriever, query engine).
- :mod:`rag_demo.cli` exposes ``ingest`` / ``ask`` / ``eval`` subcommands.
- :mod:`rag_demo.eval` runs the bundled golden set against the pipeline.
"""

from rag_demo.pipeline import (
    DEFAULT_DATA_DIR,
    DEFAULT_STORAGE_DIR,
    PipelineConfig,
    build_query_engine,
    ingest,
    load_query_engine,
)

__all__ = [
    "DEFAULT_DATA_DIR",
    "DEFAULT_STORAGE_DIR",
    "PipelineConfig",
    "build_query_engine",
    "ingest",
    "load_query_engine",
]
