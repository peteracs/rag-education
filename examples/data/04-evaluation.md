# Evaluation, in practice

You cannot improve a RAG system you cannot measure. Build the evaluation
harness the same week you build the first pipeline — it is cheap to add then
and expensive to retrofit later.

## Metrics that matter

- **Retrieval hit-rate@k.** Of the questions in the golden set, what fraction
  had at least one ground-truth source in the top-k retrieved chunks? This is
  the single most important number; everything downstream depends on it.
- **Context precision.** Of the chunks retrieved, what fraction are actually
  relevant? High recall with low precision means the LLM is wading through
  noise.
- **Faithfulness.** Of the claims the LLM made, what fraction are
  entailed by the retrieved context? This catches hallucinations the LLM
  produces *despite* having the right context.
- **Answer relevance.** Does the answer actually address the question? An
  unfaithful answer can still be relevant; a faithful answer can still miss
  the point.

## The golden set

Aim for 50–200 hand-written questions covering the long tail of expected
queries. For each question, record the question text, the expected answer,
and the IDs of the documents (or chunks) that contain the answer. Store it as
plain YAML or JSON so it diffs cleanly in code review.

Refresh 10–20% of the set every quarter to keep it from going stale and to
prevent the system from overfitting to a frozen distribution.

## Regression CI

Run the evaluation harness on every pull request that touches the pipeline.
Block merges that lower hit-rate@3 by more than two percentage points
without a written justification. This single rule is what separates a RAG
demo from a RAG system that stays good in production.
