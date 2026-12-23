"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Cpu } from "lucide-react";
import DocumentSidebar from "@/components/DocumentSidebar";
import ChatPanel from "@/components/ChatPanel";
import { checkHealth, DocumentItem, listDocuments } from "@/lib/api";

export default function Home() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  const refreshDocuments = useCallback(async () => {
    setIsLoadingDocs(true);
    try {
      const docs = await listDocuments();
      setDocuments(docs);
    } catch {
      // Handled by health indicator
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const health = await checkHealth();
        setBackendOnline(health.status === "ok");
      } catch {
        setBackendOnline(false);
      }
      await refreshDocuments();
    };
    init();
  }, [refreshDocuments]);

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 relative overflow-hidden">
      {/* Subtle Neon Ambient Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-purple-600/10 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col min-h-screen gap-5">
        {/* Top Bar */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-600/20 border border-cyan-500/30 neon-glow">
              <Cpu className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-cyan-300 via-purple-300 to-fuchsia-400 bg-clip-text text-transparent">
                NeonRAG
              </h1>
              <p className="text-xs text-zinc-500">
                Hybrid Vector + BM25 Document Intelligence
              </p>
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 flex flex-col lg:flex-row gap-5 min-h-0">
          <DocumentSidebar
            documents={documents}
            isLoadingDocs={isLoadingDocs}
            backendOnline={backendOnline}
            onRefreshDocs={refreshDocuments}
          />
          <ChatPanel />
        </main>
      </div>
    </div>
  );
}
