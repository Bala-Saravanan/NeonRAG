import os
import uuid

from qdrant_client import QdrantClient
from qdrant_client.http.models import FieldCondition, MatchValue
from qdrant_client.models import Distance, Filter, PointStruct, VectorParams

QDRANT_URL = os.getenv("QDRANT_URL")
client = QdrantClient(url=QDRANT_URL) if QDRANT_URL else QdrantClient(path="./qdrant_data")

COLLECTION_NAME = "document"

def create_collections(vector_size: int):
    collections = client.get_collections().collections
    exists = any(collectin.name == COLLECTION_NAME for collectin in collections)
    if exists:
        return

    client.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=VectorParams(
            size=vector_size,
            distance=Distance.COSINE
        )
    )

def store_embedding(embeddings):
    points = []
    for item in embeddings:
        points.append(PointStruct(
            id=str(uuid.uuid4()),
            vector=item["embedding"],
            payload={
                "text": item["text"],
                "document_id": item["document_id"],
                "filename": item["filename"],
                "chunk_index": item["chunk_index"],
            }
        ))

    client.upsert(collection_name=COLLECTION_NAME, points=points)

def list_documents():
    if not client.collection_exists(COLLECTION_NAME):
        return []

    documents = {}
    offset = None

    while True:
        points, offset = client.scroll(
            collection_name=COLLECTION_NAME,
            limit=1000,
            with_payload=True,
            with_vectors=False,
            offset=offset,
        )

        for point in points:
            payload = point.payload
            document_id = payload["document_id"]

            if document_id not in documents:
                documents[document_id] = {
                    "document_id": document_id,
                    "filename": payload["filename"],
                    "chunks": 0,
                }

            documents[document_id]["chunks"] += 1

        if offset is None:
            break

    return list(documents.values())

def delete_document(document_id: str):
    client.delete(
        collection_name=COLLECTION_NAME,
        points_selector=Filter(
            must=[
                FieldCondition(
                    key="document_id",
                    match=MatchValue(
                        value=document_id,
                    )
                )
            ]
        )
    )

def list_chunks():
    if not client.collection_exists(COLLECTION_NAME):
        return []

    chunks = []

    offset = None

    while True:
        points, offset = client.scroll(
            collection_name=COLLECTION_NAME,
            limit=100,
            with_payload=True,
            with_vectors=False,
            offset=offset,
        )

        for point in points:
            chunks.append(
                {
                    "text": point.payload["text"],
                    "document_id": point.payload["document_id"],
                    "filename": point.payload["filename"],
                    "chunk_index": point.payload["chunk_index"],
                }
            )

        if offset is None:
            break

    return chunks

