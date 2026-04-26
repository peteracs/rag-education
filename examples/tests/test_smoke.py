"""A tiny smoke test — runs ingest + a single ask end-to-end.

Skipped automatically if the environment is missing required network
dependencies (e.g. no internet to download the local embedding model on the
first run, no API key for the hosted path). The point is to verify the
plumbing, not to grade answer quality.
"""

from __future__ import annotations

import os
import shutil
import unittest
from pathlib import Path

from rag_demo.pipeline import PipelineConfig, ingest, load_query_engine


class SmokeTest(unittest.TestCase):
    def setUp(self) -> None:
        self.config = PipelineConfig.from_env()
        # Use a throw-away storage dir so we don't trample the user's index.
        self.config.storage_dir = Path(__file__).parent / "_storage"
        if self.config.storage_dir.exists():
            shutil.rmtree(self.config.storage_dir)

    def tearDown(self) -> None:
        if self.config.storage_dir.exists():
            shutil.rmtree(self.config.storage_dir)

    def test_ingest_then_ask(self) -> None:
        if not self.config.use_openai and not os.getenv("RAG_DEMO_ALLOW_LOCAL_DOWNLOAD"):
            self.skipTest(
                "No OPENAI_API_KEY set and the local embedding model would be "
                "downloaded from HuggingFace. Set RAG_DEMO_ALLOW_LOCAL_DOWNLOAD=1 "
                "to opt in."
            )

        index = ingest(self.config)
        self.assertGreater(len(index.docstore.docs), 0)

        engine = load_query_engine(self.config)
        response = engine.query("What is RAG?")
        self.assertGreater(len(response.source_nodes), 0)


if __name__ == "__main__":
    unittest.main()
