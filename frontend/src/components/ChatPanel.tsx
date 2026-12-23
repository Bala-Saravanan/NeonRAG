"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Sparkles,
  User,
  Bot,
  ChevronDown,
  ChevronUp,
  Plus,
  Loader2,
  BookOpen,
} from "lucide-react";
import {
  sendChatMessageStream,
  listSessions,
  getSessionHistory,
  SessionItem,
  SourceItem,
} from "@/lib/api";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceItem[];
  isError?: boolean;
}

export default function ChatPanel() {
  const [sessionId, setSessionId] = useState<string>("");
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const refreshSessions = async () => {
    try {
      const data = await listSessions();
      setSessions(data);
    } catch {
      // Ignore if backend is offline
    }
  };

  useEffect(() => {
    setSessionId(crypto.randomUUID());
    refreshSessions();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleNewSession = () => {
    setSessionId(crypto.randomUUID());
    setMessages([]);
    setExpandedSources({});
  };

  const handleSelectSession = async (selectedId: string) => {
    if (!selectedId || selectedId === sessionId) return;
    setSessionId(selectedId);
    setExpandedSources({});
    try {
      const history = await getSessionHistory(selectedId);
      setMessages(
        history.map((m) => ({
          id: crypto.randomUUID(),
          role: m.role,
          content: m.content,
        }))
      );
    } catch {
      setMessages([]);
    }
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending || !sessionId) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };

    const botMsgId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: botMsgId, role: "assistant", content: "" },
    ]);
    setInput("");
    setIsSending(true);

    try {
      await sendChatMessageStream(trimmed, sessionId, {
        onSources: (sources) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === botMsgId ? { ...m, sources } : m))
          );
        },
        onToken: (token) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId ? { ...m, content: m.content + token } : m
            )
          );
        },
      });
    } catch (err) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId
            ? {
                ...m,
                content:
                  err instanceof Error
                    ? err.message
                    : "Failed to get a response from the backend.",
                isError: true,
              }
            : m
        )
      );
    } finally {
      setIsSending(false);
      refreshSessions();
    }
  };

  const toggleSources = (msgId: string) => {
    setExpandedSources((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  return (
    <section className="flex-1 flex flex-col bg-[#09090d]/90 border border-zinc-800/80 rounded-2xl overflow-hidden neon-glow min-h-[540px]">
      {/* Chat Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-800/80 bg-zinc-950/60">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-fuchsia-500/20 border border-purple-500/30">
            <Sparkles className="w-4 h-4 text-purple-300" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">RAG Assistant</h2>
            <p className="text-[11px] text-zinc-500 font-mono">
              Session: {sessionId ? `${sessionId.slice(0, 8)}...` : "initializing"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sessions.length > 0 && (
            <select
              value={sessions.some((s) => s.session_id === sessionId) ? sessionId : ""}
              onChange={(e) => handleSelectSession(e.target.value)}
              className="max-w-44 px-2.5 py-1.5 rounded-xl text-xs bg-zinc-900 text-zinc-200 border border-zinc-700/80 focus:outline-none focus:border-cyan-500/50 truncate"
              title="Switch previous session"
            >
              <option value="" disabled>
                Previous sessions...
              </option>
              {sessions.map((s) => (
                <option key={s.session_id} value={s.session_id}>
                  {s.title} ({s.message_count})
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleNewSession}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700/80 hover:border-cyan-500/50 transition"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-400" />
            New Session
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-12">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500/20 via-purple-500/20 to-fuchsia-500/20 border border-cyan-500/30 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-cyan-300" />
            </div>
            <h3 className="text-base font-semibold bg-gradient-to-r from-cyan-300 via-purple-300 to-fuchsia-400 bg-clip-text text-transparent">
              Ask anything about your documents
            </h3>
            <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
              Hybrid search (vector + BM25) with CrossEncoder reranking retrieves the
              most relevant chunks and grounds every answer in your uploaded PDFs.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.role === "assistant" && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-purple-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-cyan-300" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-gradient-to-r from-cyan-600/90 to-purple-600/90 text-white shadow-lg shadow-cyan-950/30"
                    : msg.isError
                    ? "bg-rose-500/10 border border-rose-500/30 text-rose-300"
                    : "bg-zinc-950/80 border border-zinc-800/90 text-zinc-200"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">
                  {msg.content || (isSending ? (
                    <span className="inline-flex items-center gap-2 text-xs text-zinc-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                      Retrieving context &amp; generating answer...
                    </span>
                  ) : null)}
                </p>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-zinc-800/80">
                    <button
                      onClick={() => toggleSources(msg.id)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 transition"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {msg.sources.length}{" "}
                      {msg.sources.length === 1 ? "Source" : "Sources"}
                      {expandedSources[msg.id] ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {expandedSources[msg.id] && (
                      <div className="mt-2 space-y-2">
                        {msg.sources.map((src, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-zinc-900/70 border border-zinc-800 text-xs text-zinc-400 leading-relaxed"
                          >
                            <span className="text-[10px] font-mono uppercase tracking-wider text-purple-400 block mb-1">
                              Chunk {idx + 1}
                            </span>
                            {src.text}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <div className="w-8 h-8 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4 text-zinc-300" />
                </div>
              )}
            </div>
          ))
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <div className="p-4 border-t border-zinc-800/80 bg-zinc-950/70">
        <div className="flex items-end gap-2.5 neon-border rounded-2xl p-2">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask a question about your uploaded PDFs..."
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder-zinc-500 px-2.5 py-2 resize-none focus:outline-none max-h-32"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isSending}
            className="p-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
            title="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
