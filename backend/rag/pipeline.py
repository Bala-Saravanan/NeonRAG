import json
from llm.chat import chat, chat_stream
from memory.history import get_history, add_message
from retrieval.retriever import retrieve

def ask(question: str, session_id):
    chunks = retrieve(question)
    context = "\n\n".join(chunk["text"] for chunk in chunks)
    history = get_history(session_id)
    answer = chat(question, context, history)

    add_message(session_id, "user", question)
    add_message(session_id, "assistant", answer)
    sources = [
        {
            "text": chunk["text"]
        }
        for chunk in chunks
    ]

    return {
        "answer": answer,
        "sources": sources
    }


def ask_stream(question: str, session_id):
    chunks = retrieve(question)
    context = "\n\n".join(chunk["text"] for chunk in chunks)
    history = get_history(session_id)
    sources = [{"text": chunk["text"]} for chunk in chunks]

    yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"

    full_answer = []
    for token in chat_stream(question, context, history):
        full_answer.append(token)
        yield f"data: {json.dumps({'type': 'token', 'token': token})}\n\n"

    add_message(session_id, "user", question)
    add_message(session_id, "assistant", "".join(full_answer))
    yield f"data: {json.dumps({'type': 'done'})}\n\n"




