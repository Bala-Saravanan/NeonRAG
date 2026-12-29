from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from rag.pipeline import ask, ask_stream
from memory.history import get_history, list_sessions


class ChatRequest(BaseModel):
    question: str
    session_id: str

router = APIRouter(prefix="/chat", tags=["chat"])

@router.post("/")
def chat(request: ChatRequest):
    answer = ask(request.question, session_id=request.session_id)
    return answer


@router.post("/stream")
def chat_stream_endpoint(request: ChatRequest):
    return StreamingResponse(
        ask_stream(request.question, session_id=request.session_id),
        media_type="text/event-stream",
    )


@router.get("/sessions")
def get_sessions():
    return list_sessions()


@router.get("/history/{session_id}")
def get_session_history(session_id: str):
    return get_history(session_id)

