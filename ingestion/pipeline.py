from ingestion.chunker import chunk_pdf
from ingestion.embedder import embed_text
from db.qdrant import create_collections, store_embedding
from retrieval.keyword_search import invalidate_bm25_cache

def ingest_pdf(pdf_path, document_id, filename):
    chunks = chunk_pdf(pdf_path)
    embeddings = embed_text(chunks, document_id=document_id, filename=filename)

    if embeddings:
        vector_size = len(embeddings[0]["embedding"])
        create_collections(vector_size)
        store_embedding(embeddings)
        invalidate_bm25_cache()


    return {
        "chunks": len(chunks),
        "vectors": len(embeddings),
    }