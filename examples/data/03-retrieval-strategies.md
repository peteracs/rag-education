# Retrieval strategies

The retriever decides which chunks the LLM gets to see. Quality here sets a
hard ceiling on the quality of the final answer: the synthesis stage cannot
recover information that was never retrieved.

## Dense retrieval

Dense retrieval embeds the query into the same vector space as the chunks and
returns the top-k nearest neighbours. It excels when the query and the
relevant chunks are paraphrases of one another — semantic match without
shared keywords. It struggles with rare proper nouns, identifiers, or
acronyms that the embedding model never saw in training.

## Sparse retrieval (BM25)

BM25 is a lexical scoring function that rewards exact term overlap and
penalises common words. It is perfect for product SKUs, error codes, statute
numbers, and any other content where the user is likely to type the exact
string they want to find. BM25 does not require an embedding model and runs
on a CPU in microseconds.

## Hybrid retrieval

Hybrid retrieval runs both dense and sparse retrievers in parallel and fuses
the results. The recommended fusion strategy is **reciprocal rank fusion**
(RRF), which scores each candidate by the sum of `1 / (k + rank_i)` across
the two retrievers, with `k` typically set to 60. RRF is parameter-free, has
no calibration step, and consistently outperforms either retriever alone on
heterogeneous corpora.

## Reranking

Once the retriever produces a candidate set of, say, 20 chunks, a
cross-encoder reranker can re-order them by jointly attending to the query
and each candidate. Cross-encoders are slow per pair but only run on the top
candidates, so the additional latency is bounded. A reranker typically lifts
hit-rate@3 by 10–20 percentage points on top of dense+BM25.

## Top-k

`top_k = 4` is a sensible default for short prose. Increase it to 6–8 for
long documents where the answer span is longer than a single chunk; never
exceed the LLM's context window after accounting for the prompt and the
generated response.
