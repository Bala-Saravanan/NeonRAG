history = {}

def get_history(session_id):
    return history.get(session_id, [])

def add_message(session_id, role, content):
    if session_id not in history:
        history[session_id] = []

    history[session_id].append({
        "role": role,
        "content": content
    })


def list_sessions():
    sessions = []
    for session_id, msgs in history.items():
        first_user = next((m["content"] for m in msgs if m["role"] == "user"), "New Chat")
        title = first_user[:40] + ("..." if len(first_user) > 40 else "")
        sessions.append({
            "session_id": session_id,
            "title": title,
            "message_count": len(msgs),
        })
    return list(reversed(sessions))
