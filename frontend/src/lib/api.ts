const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export interface HealthResponse {
  status: string;
}

export interface DocumentItem {
  document_id: string;
  filename: string;
  chunks: number;
}

export interface UploadResponse {
  message: string;
  document_id: string;
  filename: string;
}

export interface UploadProgress {
  stage: "queued" | "chunking" | "embedding" | "indexing" | "done" | "error";
  progress: number;
  message: string;
}

export interface SourceItem {
  text: string;
}

export interface ChatResponse {
  answer: string;
  sources: SourceItem[];
}

export interface SessionItem {
  session_id: string;
  title: string;
  message_count: number;
}

export interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

export async function checkHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return res.json();
}

export async function listDocuments(): Promise<DocumentItem[]> {
  const res = await fetch(`${API_BASE_URL}/documents/`, {
    method: "POST",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch documents (${res.status})`);
  }
  return res.json();
}

export async function uploadPdf(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/upload/`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Upload failed" }));
    throw new Error(err.detail || `Upload failed (${res.status})`);
  }

  return res.json();
}

export async function deleteDocument(documentId: string): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE_URL}/documents/${encodeURIComponent(documentId)}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    throw new Error(`Failed to delete document (${res.status})`);
  }

  return res.json();
}

export async function sendChatMessage(
  question: string,
  sessionId: string
): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE_URL}/chat/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, session_id: sessionId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Chat request failed" }));
    throw new Error(err.detail || `Chat request failed (${res.status})`);
  }

  return res.json();
}

export async function sendChatMessageStream(
  question: string,
  sessionId: string,
  handlers: {
    onSources?: (sources: SourceItem[]) => void;
    onToken: (token: string) => void;
  }
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, session_id: sessionId }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Chat stream failed" }));
    throw new Error(err.detail || `Chat stream failed (${res.status})`);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error("Streaming response body is unavailable");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data: ")) continue;
      const payload = JSON.parse(trimmed.slice(6));
      if (payload.type === "sources" && handlers.onSources) {
        handlers.onSources(payload.sources);
      } else if (payload.type === "token" && payload.token) {
        handlers.onToken(payload.token);
      }
    }
  }
}

export async function listSessions(): Promise<SessionItem[]> {
  const res = await fetch(`${API_BASE_URL}/chat/sessions`, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Failed to load sessions (${res.status})`);
  }
  return res.json();
}

export async function getSessionHistory(sessionId: string): Promise<HistoryMessage[]> {
  const res = await fetch(
    `${API_BASE_URL}/chat/history/${encodeURIComponent(sessionId)}`,
    { cache: "no-store" }
  );
  if (!res.ok) {
    throw new Error(`Failed to load session history (${res.status})`);
  }
  return res.json();
}

export function subscribeUploadStatus(
  documentId: string,
  onUpdate: (progress: UploadProgress) => void,
  onError?: () => void
): () => void {
  const es = new EventSource(
    `${API_BASE_URL}/upload/status/${encodeURIComponent(documentId)}`
  );

  es.onmessage = (event) => {
    try {
      const data: UploadProgress = JSON.parse(event.data);
      onUpdate(data);
      if (data.stage === "done" || data.stage === "error") {
        es.close();
      }
    } catch {
      // Ignore malformed event
    }
  };

  es.onerror = () => {
    es.close();
    if (onError) onError();
  };

  return () => es.close();
}
