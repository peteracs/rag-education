# RAG, in one page

Retrieval-Augmented Generation (RAG) is the pattern of grounding a large
language model in a set of trusted documents at query time. Instead of asking
the model to answer from its parametric memory alone, you first retrieve a
small set of relevant passages and pass them to the model as additional
context. The model then synthesizes an answer that is anchored in the
retrieved evidence, which dramatically reduces hallucination and lets you cite
sources back to the user.

A canonical RAG pipeline has five stages and they always run in this order:

1. **Load.** Read the source material — PDFs, web pages, code, databases —
   into a uniform `Document` representation that carries text, metadata, and
   provenance.
2. **Index.** Split each document into smaller `Node` chunks, vectorize them
   with an embedding model, and write the vectors plus the original text to
   a vector store.
3. **Retrieve.** At query time, embed the user's question, run a similarity
   search against the store, and (optionally) re-rank the candidates with a
   cross-encoder.
4. **Synthesize.** Compose a prompt that combines the question with the
   retrieved context, send it to the LLM, and parse the response.
5. **Evaluate.** Score the system on a frozen golden set of question/answer
   pairs to detect regressions before they ship.

The five stages are decoupled: you can swap embedding models, vector stores,
retrievers, or LLMs without touching the others. That decoupling is the
single biggest reason RAG remains the dominant pattern for production LLM
applications.
