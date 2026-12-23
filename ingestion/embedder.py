from langchain_ollama import OllamaEmbeddings

MODEL="nomic-embed-text"

def embed_text(chunks, document_id, filename):
    embeddings = OllamaEmbeddings(
        model=MODEL,
    )
    vectors = embeddings.embed_documents(
        [chunk for chunk in chunks]
    )

    return [
        {
            "text": chunk,
            "document_id": document_id,
            "filename": filename,
            "chunk_index": idx,
            "embedding": vector,
        }
        for idx, (chunk, vector) in enumerate(zip(chunks, vectors))
    ]