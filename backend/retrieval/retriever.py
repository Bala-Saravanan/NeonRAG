from retrieval.hybrid_search import hybrid_search


def retrieve(question, limit=5):
    return hybrid_search(question, limit)