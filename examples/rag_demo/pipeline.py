"""Pipeline wiring for the RAG demo.

Reading this module top-to-bottom is the fastest way to understand how the
five RAG stages map onto LlamaIndex objects:

    Load           -> SimpleDirectoryReader
    Chunk + Embed  -> SentenceSplitter + (OpenAI|HuggingFace)Embedding
    Index + Store  -> VectorStoreIndex + StorageContext (persisted to disk)
    Retrieve       -> VectorIndexRetriever
    Synthesize     -> RetrieverQueryEngine + (LLM | retrieval-only fallback)

The two public entrypoints are :func:`ingest` (build + persist the index)
and :func:`build_query_engine` (load it back and return a query engine).
Both are thin wrappers around the same :class:`PipelineConfig`, so the CLI
and your own scripts stay in sync.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

from dotenv import load_dotenv
from llama_index.core import (
    Settings,
    SimpleDirectoryReader,
    StorageContext,
    VectorStoreIndex,
    load_index_from_storage,
)
from llama_index.core.node_parser import SentenceSplitter
from llama_index.core.query_engine import RetrieverQueryEngine
from llama_index.core.response_synthesizers import ResponseMode, get_response_synthesizer

PACKAGE_ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = PACKAGE_ROOT.parent
DEFAULT_DATA_DIR = PROJECT_ROOT / "data"
DEFAULT_STORAGE_DIR = PROJECT_ROOT / "storage"


@dataclass
class PipelineConfig:
    """All knobs the pipeline reads, in one place.

    Defaults are populated from ``.env`` (loaded by :func:`_load_env_once`)
    so the CLI and the library API see identical configuration.
    """

    data_dir: Path = DEFAULT_DATA_DIR
    storage_dir: Path = DEFAULT_STORAGE_DIR
    chunk_size: int = 512
    chunk_overlap: int = 64
    top_k: int = 4
    openai_llm_model: str = "gpt-4o-mini"
    openai_embed_model: str = "text-embedding-3-small"
    local_embed_model: str = "BAAI/bge-small-en-v1.5"
    openai_api_key: Optional[str] = None
    extras: dict = field(default_factory=dict)

    @classmethod
    def from_env(cls) -> "PipelineConfig":
        _load_env_once()
        return cls(
            chunk_size=int(os.getenv("RAG_DEMO_CHUNK_SIZE", "512")),
            chunk_overlap=int(os.getenv("RAG_DEMO_CHUNK_OVERLAP", "64")),
            top_k=int(os.getenv("RAG_DEMO_TOP_K", "4")),
            openai_llm_model=os.getenv("RAG_DEMO_OPENAI_LLM", "gpt-4o-mini"),
            openai_embed_model=os.getenv("RAG_DEMO_OPENAI_EMBED", "text-embedding-3-small"),
            local_embed_model=os.getenv("RAG_DEMO_LOCAL_EMBED", "BAAI/bge-small-en-v1.5"),
            openai_api_key=(os.getenv("OPENAI_API_KEY") or "").strip() or None,
        )

    @property
    def use_openai(self) -> bool:
        return bool(self.openai_api_key)


_ENV_LOADED = False


def _load_env_once() -> None:
    """Load ``.env`` from the examples folder, if present, exactly once."""

    global _ENV_LOADED
    if _ENV_LOADED:
        return
    candidate = PROJECT_ROOT / ".env"
    if candidate.exists():
        load_dotenv(candidate, override=False)
    else:
        load_dotenv(override=False)
    _ENV_LOADED = True


def _configure_settings(config: PipelineConfig) -> None:
    """Bind the embedder + LLM + chunker to LlamaIndex global Settings.

    Settings is LlamaIndex's dependency-injection container. Components built
    after this call (Index, Retriever, QueryEngine) all read from it, so
    setting these once at the top of the pipeline is enough.
    """

    Settings.node_parser = SentenceSplitter(
        chunk_size=config.chunk_size,
        chunk_overlap=config.chunk_overlap,
    )

    if config.use_openai:
        from llama_index.embeddings.openai import OpenAIEmbedding
        from llama_index.llms.openai import OpenAI

        Settings.embed_model = OpenAIEmbedding(
            model=config.openai_embed_model,
            api_key=config.openai_api_key,
        )
        Settings.llm = OpenAI(
            model=config.openai_llm_model,
            api_key=config.openai_api_key,
            temperature=0.1,
        )
    else:
        from llama_index.embeddings.huggingface import HuggingFaceEmbedding

        Settings.embed_model = HuggingFaceEmbedding(model_name=config.local_embed_model)
        # No LLM available: the query engine will run in retrieval-only mode.
        Settings.llm = None  # type: ignore[assignment]


def ingest(config: Optional[PipelineConfig] = None) -> VectorStoreIndex:
    """Read ``data/``, chunk + embed it, and persist a vector store.

    Returns the freshly-built index so callers can keep using it in-process
    without an extra disk round-trip.
    """

    config = config or PipelineConfig.from_env()
    _configure_settings(config)

    if not config.data_dir.exists() or not any(config.data_dir.iterdir()):
        raise FileNotFoundError(
            f"No documents found in {config.data_dir}. "
            "Add files to data/ before running `ingest`."
        )

    documents = SimpleDirectoryReader(
        input_dir=str(config.data_dir),
        recursive=True,
        filename_as_id=True,
    ).load_data()

    index = VectorStoreIndex.from_documents(documents, show_progress=True)

    config.storage_dir.mkdir(parents=True, exist_ok=True)
    index.storage_context.persist(persist_dir=str(config.storage_dir))
    return index


def load_query_engine(config: Optional[PipelineConfig] = None) -> RetrieverQueryEngine:
    """Reload the persisted index and wrap it in a query engine."""

    config = config or PipelineConfig.from_env()
    _configure_settings(config)

    if not config.storage_dir.exists():
        raise FileNotFoundError(
            f"No persisted index at {config.storage_dir}. Run `ingest` first."
        )

    storage_context = StorageContext.from_defaults(persist_dir=str(config.storage_dir))
    index = load_index_from_storage(storage_context)

    response_mode = ResponseMode.COMPACT if config.use_openai else ResponseMode.NO_TEXT
    synthesizer = get_response_synthesizer(response_mode=response_mode)

    return index.as_query_engine(
        similarity_top_k=config.top_k,
        response_synthesizer=synthesizer,
    )


def build_query_engine(config: Optional[PipelineConfig] = None) -> RetrieverQueryEngine:
    """Convenience helper: ingest if needed, then return a query engine.

    Use this from notebooks or one-off scripts. The CLI prefers the explicit
    ``ingest`` / ``ask`` split so each stage is independently observable.
    """

    config = config or PipelineConfig.from_env()
    if not config.storage_dir.exists():
        ingest(config)
    return load_query_engine(config)
