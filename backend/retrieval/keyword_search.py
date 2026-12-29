from rank_bm25 import BM25Okapi
from db.qdrant import list_chunks

_cached_chunks = None
_cached_bm25 = None


def invalidate_bm25_cache():
    global _cached_chunks, _cached_bm25
    _cached_chunks = None
    _cached_bm25 = None


def _get_bm25_index():
    global _cached_chunks, _cached_bm25
    if _cached_bm25 is None or _cached_chunks is None:
        chunks = list_chunks()
        if not chunks:
            return [], None
        corpus = [chunk["text"].split() for chunk in chunks]
        _cached_chunks = chunks
        _cached_bm25 = BM25Okapi(corpus)
    return _cached_chunks, _cached_bm25


def keyword_search(question, limit=10):
    chunks, bm25 = _get_bm25_index()

    if not chunks or bm25 is None:
        return []

    scores = bm25.get_scores(question.split())

    results = []

    for chunk, score in zip(chunks, scores):
        results.append({**chunk, "score": float(score)})

    results.sort(
        key=lambda x: x["score"], reverse=True
    )

    return results[:limit]