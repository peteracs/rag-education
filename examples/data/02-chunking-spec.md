# Chunking specification

Chunking is the process of splitting a `Document` into smaller `Node` objects
that fit inside the embedding model's input window and the LLM's context
window. The defaults below are tuned for general English prose and a 512-token
embedding model.

## Default parameters

| Parameter         | Default | Reason                                          |
| ----------------- | ------- | ----------------------------------------------- |
| `chunk_size`      | 512     | Roughly one semantic paragraph; fits in window. |
| `chunk_overlap`   | 64      | ~12% overlap retains context at chunk borders.  |
| `paragraph_break` | `\n\n`  | Preserve author intent before falling back.     |

## When to deviate

- **Code or structured data.** Increase `chunk_size` to 1024 and split on
  function or class boundaries. Code tokens are denser, so a 512-token chunk
  often contains less semantic content than the same number of prose tokens.
- **Conversational logs.** Drop `chunk_size` to 256 with no overlap and split
  on speaker turn. Each turn is its own retrievable unit, and overlap leaks
  speaker A's content into speaker B's chunk, which confuses the LLM.
- **Long-form reports.** Use a hierarchical splitter that emits both paragraph
  chunks and section-level chunks. The retriever can return whichever
  granularity the question demands.

## Why overlap matters

Without overlap, an answer that straddles a chunk boundary becomes
unretrievable: half the relevant text lives in chunk *N* and half in chunk
*N+1*, and neither chunk on its own scores highly enough to make the top-k.
Overlap of 10–15% recovers most of those borderline cases at a small storage
cost.

Always store the original document offset on each chunk's metadata so the UI
can highlight the exact span the answer came from.
