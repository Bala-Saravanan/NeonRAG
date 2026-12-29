from fastapi import APIRouter
from db.qdrant import list_documents, delete_document
from retrieval.keyword_search import invalidate_bm25_cache

router = APIRouter(prefix="/documents", tags=["documents"])

@router.post("/")
async def get_documents():
    return list_documents()

@router.delete("/{document_id}")
async def remove_document(document_id: str):
    delete_document(document_id)
    invalidate_bm25_cache()
    return {"message": "Document deleted"}
