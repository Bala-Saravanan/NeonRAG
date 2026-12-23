from sentence_transformers import CrossEncoder

MODEL = "cross-encoder/ms-marco-MiniLM-L-6-v2"

_model = None


def _get_model():
    global _model
    if _model is None:
        _model = CrossEncoder(MODEL)
    return _model


def rerank(question, chunks):
    if not chunks:
        return []

    pairs = [
        (question, chunk["text"])
        for chunk in chunks
    ]

    scores = _get_model().predict(pairs)

    ranked = []

    for chunk, score in zip(chunks, scores):
        ranked.append(
            {
                **chunk,
                "rerank_score": float(score),
            }
        )

    ranked.sort(
        key=lambda item: item["rerank_score"],
        reverse=True,
    )

    return ranked