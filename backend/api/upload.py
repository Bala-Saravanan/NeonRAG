from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, UploadFile, HTTPException, status, File

from ingestion.pipeline import ingest_pdf

router = APIRouter(prefix="/upload", tags=["Upload"])

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

@router.post("/", status_code=status.HTTP_202_ACCEPTED)
async def upload(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only pdf files are allowed")

    document_id = str(uuid4())

    filename = f"{uuid4()}.pdf"
    file_path = UPLOAD_DIR / filename

    with open(file_path, "wb") as f:
        f.write(await file.read())

    background_tasks.add_task(
        ingest_pdf,
        pdf_path=file_path,
        document_id=document_id,
        filename=file.filename,
    )

    return {
        "message": "Upload accepted, indexing in background",
        "document_id": document_id,
        "filename": file.filename,
    }
