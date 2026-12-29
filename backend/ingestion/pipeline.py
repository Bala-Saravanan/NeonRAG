from ingestion.chunker import chunk_pdf
from ingestion.embedder import embed_text
from db.qdrant import create_collections, store_embedding
from retrieval.keyword_search import invalidate_bm25_cache

upload_status: dict[str, dict] = {}


def set_upload_status(document_id: str, stage: str, progress: int, message: str):
    upload_status[document_id] = {
        "stage": stage,
        "progress": progress,
        "message": message,
    }


def ingest_pdf(pdf_path, document_id, filename):
    try:
        set_upload_status(document_id, "chunking", 25, "Parsing & chunking PDF...")
        chunks = chunk_pdf(pdf_path)

        set_upload_status(document_id, "embedding", 60, f"Embedding {len(chunks)} chunks...")
        embeddings = embed_text(chunks, document_id=document_id, filename=filename)

        if embeddings:
            set_upload_status(document_id, "indexing", 85, "Storing vectors in Qdrant...")
            vector_size = len(embeddings[0]["embedding"])
            create_collections(vector_size)
            store_embedding(embeddings)
            invalidate_bm25_cache()

        set_upload_status(
            document_id,
            "done",
            100,
            f'Indexed "{filename}" ({len(chunks)} chunks)',
        )
        return {
            "chunks": len(chunks),
            "vectors": len(embeddings),
        }
    except Exception as exc:
        set_upload_status(document_id, "error", 0, str(exc))
        raise
