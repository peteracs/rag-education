"""Evaluation harness for the bundled golden set.

The harness is deliberately simple: it scores **retrieval hit-rate@k**, which
is the single most predictive metric for downstream answer quality. A more
elaborate framework (RAGAS, TruLens, ARES, ...) can be plugged in later by
re-using :func:`run_eval` to drive the questions through the same pipeline.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable, Optional

import yaml

from rag_demo.pipeline import (
    PROJECT_ROOT,
    PipelineConfig,
    load_query_engine,
)

DEFAULT_GOLDEN_PATH = PROJECT_ROOT / "eval" / "qa.yaml"


@dataclass
class GoldenItem:
    question: str
    expected_sources: list[str]
    notes: Optional[str] = None


@dataclass
class EvalResult:
    item: GoldenItem
    retrieved_sources: list[str]
    retrieved_scores: list[float]
    hit: bool


@dataclass
class EvalSummary:
    items: list[EvalResult] = field(default_factory=list)
    top_k: int = 0

    @property
    def hit_rate(self) -> float:
        if not self.items:
            return 0.0
        return sum(1 for r in self.items if r.hit) / len(self.items)


def load_golden(path: Path = DEFAULT_GOLDEN_PATH) -> list[GoldenItem]:
    raw = yaml.safe_load(path.read_text(encoding="utf-8")) or []
    return [
        GoldenItem(
            question=row["question"],
            expected_sources=list(row.get("sources", [])),
            notes=row.get("notes"),
        )
        for row in raw
    ]


def _source_name(metadata: dict) -> str:
    """Return the most useful identifier for a retrieved chunk's source.

    LlamaIndex's SimpleDirectoryReader populates ``file_name`` (and falls
    back to ``file_path``); the golden set is keyed off ``file_name``.
    """

    return (
        metadata.get("file_name")
        or Path(metadata.get("file_path", "")).name
        or "<unknown>"
    )


def run_eval(
    items: Iterable[GoldenItem],
    config: Optional[PipelineConfig] = None,
) -> EvalSummary:
    config = config or PipelineConfig.from_env()
    engine = load_query_engine(config)
    summary = EvalSummary(top_k=config.top_k)

    for item in items:
        response = engine.query(item.question)
        retrieved_sources = [_source_name(n.metadata) for n in response.source_nodes]
        retrieved_scores = [
            float(n.score) if n.score is not None else 0.0 for n in response.source_nodes
        ]
        # Hit if *any* expected source is recovered in the top-k.
        hit = any(src in retrieved_sources for src in item.expected_sources)
        summary.items.append(
            EvalResult(
                item=item,
                retrieved_sources=retrieved_sources,
                retrieved_scores=retrieved_scores,
                hit=hit,
            )
        )

    return summary


def render_summary(summary: EvalSummary) -> str:
    if not summary.items:
        return "No golden items loaded — nothing to evaluate."

    lines: list[str] = []
    lines.append(
        f"Hit-rate@{summary.top_k}: "
        f"{summary.hit_rate * 100:5.1f}%  "
        f"({sum(1 for r in summary.items if r.hit)}/{len(summary.items)})"
    )
    lines.append("")
    for i, result in enumerate(summary.items, 1):
        marker = "PASS" if result.hit else "FAIL"
        lines.append(f"[{marker}] {i:02d}. {result.item.question}")
        lines.append(f"      expected: {', '.join(result.item.expected_sources) or '<none>'}")
        retrieved_pretty = ", ".join(
            f"{src} ({score:.3f})"
            for src, score in zip(result.retrieved_sources, result.retrieved_scores)
        )
        lines.append(f"      retrieved: {retrieved_pretty or '<none>'}")
        lines.append("")
    return "\n".join(lines)
