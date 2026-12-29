import asyncio
import json
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, UploadFile, HTTPException, status, File
from fastapi.responses import StreamingResponse

from ingestion.pipeline import ingest_pdf, set_upload_status, upload_status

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

    set_upload_status(document_id, "queued", 10, "Upload received, queuing...")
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


@router.get("/status/{document_id}")
async def get_upload_status(document_id: str):
    async def event_stream():
        last_sent = None
        while True:
            current = upload_status.get(
                document_id,
                {"stage": "queued", "progress": 10, "message": "Waiting..."},
            )
            if current != last_sent:
                yield f"data: {json.dumps(current)}\n\n"
                last_sent = dict(current)
            if current["stage"] in ("done", "error"):
                break
            await asyncio.sleep(0.5)

    return StreamingResponse(event_stream(), media_type="text/event-stream")
