from docling.document_converter import DocumentConverter
from docling.chunking import HybridChunker

_converter = None
_chunker = None


def _get_converter():
    global _converter
    if _converter is None:
        _converter = DocumentConverter()
    return _converter


def _get_chunker():
    global _chunker
    if _chunker is None:
        _chunker = HybridChunker()
    return _chunker


def chunk_pdf(pdf_path: str):
    result = _get_converter().convert(pdf_path)

    chunks = []
    for chunk in _get_chunker().chunk(result.document):
        chunks.append(chunk.text)

    return chunks

