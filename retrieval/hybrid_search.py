from concurrent.futures import ThreadPoolExecutor
from retrieval.vector_search import vector_search
from retrieval.keyword_search import keyword_search
from retrieval.rerank import rerank


def hybrid_search(question, limit):
    with ThreadPoolExecutor(max_workers=2) as executor:
        vector_future = executor.submit(vector_search, question, limit * 2)
        keyword_future = executor.submit(keyword_search, question, limit * 2)
        vector = vector_future.result()
        keyword = keyword_future.result()

    merged = {}

    for chunk in vector:
        key = (
            chunk["document_id"],
            chunk["chunk_index"]
        )

        merged[key] = chunk

    for chunk in keyword:
        key = (
            chunk["document_id"],
            chunk["chunk_index"]
        )

        if key not in merged:
            merged[key] = chunk

    results = list(merged.values())

    results = rerank(question, results)

    return results[:limit]