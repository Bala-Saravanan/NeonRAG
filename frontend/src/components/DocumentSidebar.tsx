"use client";

import React, { useRef, useState } from "react";
import {
  FileText,
  Upload,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Database,
} from "lucide-react";
import {
  DocumentItem,
  UploadProgress,
  uploadPdf,
  deleteDocument,
  subscribeUploadStatus,
} from "@/lib/api";

interface DocumentSidebarProps {
  documents: DocumentItem[];
  isLoadingDocs: boolean;
  backendOnline: boolean | null;
  onRefreshDocs: () => Promise<void>;
}

export default function DocumentSidebar({
  documents,
  isLoadingDocs,
  backendOnline,
  onRefreshDocs,
}: DocumentSidebarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleFileUpload = async (file: File) => {
    if (file.type !== "application/pdf") {
      setStatusMsg({ type: "error", text: "Only PDF files are supported." });
      return;
    }

    setIsUploading(true);
    setStatusMsg(null);
    setUploadProgress({ stage: "queued", progress: 10, message: "Uploading PDF..." });
    try {
      const res = await uploadPdf(file);
      subscribeUploadStatus(
        res.document_id,
        async (progress) => {
          setUploadProgress(progress);
          if (progress.stage === "done") {
            setStatusMsg({ type: "success", text: progress.message });
            setUploadProgress(null);
            await onRefreshDocs();
          } else if (progress.stage === "error") {
            setStatusMsg({ type: "error", text: progress.message });
            setUploadProgress(null);
          }
        },
        () => {
          setUploadProgress(null);
        }
      );
    } catch (err) {
      setUploadProgress(null);
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDelete = async (documentId: string, filename: string) => {
    setDeletingId(documentId);
    setStatusMsg(null);
    try {
      await deleteDocument(documentId);
      setStatusMsg({ type: "success", text: `Deleted "${filename}"` });
      await onRefreshDocs();
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Delete failed",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <aside className="w-full lg:w-88 shrink-0 flex flex-col gap-4 bg-[#09090d]/90 border border-zinc-800/80 rounded-2xl p-4 neon-glow">
      {/* Header & Health */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-500/30">
            <Database className="w-4 h-4 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-zinc-100">
              Knowledge Base
            </h2>
            <p className="text-xs text-zinc-400">
              {documents.length} {documents.length === 1 ? "document" : "documents"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
              backendOnline === true
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : backendOnline === false
                ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                : "bg-zinc-800 text-zinc-400 border-zinc-700"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                backendOnline === true
                  ? "bg-emerald-400 animate-pulse"
                  : backendOnline === false
                  ? "bg-rose-400"
                  : "bg-zinc-500"
              }`}
            />
            {backendOnline === true
              ? "Online"
              : backendOnline === false
              ? "Offline"
              : "Checking"}
          </span>

          <button
            onClick={() => onRefreshDocs()}
            disabled={isLoadingDocs}
            title="Refresh documents"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-cyan-300 hover:bg-zinc-800/80 transition disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoadingDocs ? "animate-spin text-cyan-400" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFileUpload(file);
        }}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl p-4 border border-dashed transition-all text-center ${
          isDragging
            ? "border-cyan-400 bg-cyan-500/10"
            : "border-zinc-700/80 bg-zinc-950/60 hover:border-purple-500/60 hover:bg-zinc-900/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(file);
          }}
        />
        <div className="flex flex-col items-center gap-2">
          {isUploading ? (
            <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
          ) : (
            <div className="p-2.5 rounded-full bg-gradient-to-tr from-cyan-500/20 via-purple-500/20 to-fuchsia-500/20 border border-cyan-500/30">
              <Upload className="w-4 h-4 text-cyan-300" />
            </div>
          )}
          <div className="text-xs">
            <span className="font-medium bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-transparent">
              {isUploading ? "Ingesting PDF..." : "Click or drag PDF to upload"}
            </span>
            <p className="text-zinc-500 mt-0.5">Chunked &amp; indexed into Qdrant</p>
          </div>
        </div>
      </div>

      {/* Minimal Horizontal Upload Progress Bar */}
      {uploadProgress && (
        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="truncate">{uploadProgress.message}</span>
            <span className="font-mono text-cyan-400 shrink-0 ml-2">
              {uploadProgress.progress}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-300"
              style={{ width: `${uploadProgress.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Status Banner */}
      {statusMsg && (
        <div
          className={`flex items-start gap-2 p-2.5 rounded-xl text-xs border ${
            statusMsg.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/30 text-rose-300"
          }`}
        >
          {statusMsg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span className="break-words">{statusMsg.text}</span>
        </div>
      )}

      {/* Document List */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[180px]">
        {isLoadingDocs && documents.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-zinc-500 text-xs gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-10 px-3 text-xs text-zinc-500 border border-zinc-800/60 rounded-xl bg-zinc-950/40">
            No documents indexed yet. Upload a PDF to start chatting.
          </div>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.document_id}
              className="group flex items-center justify-between gap-2 p-3 rounded-xl bg-zinc-950/70 border border-zinc-800/80 hover:border-cyan-500/40 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-purple-400 shrink-0" />
                <div className="min-w-0">
                  <p
                    className="text-xs font-medium text-zinc-200 truncate"
                    title={doc.filename}
                  >
                    {doc.filename}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {doc.chunks} {doc.chunks === 1 ? "chunk" : "chunks"}
                  </p>
                </div>
              </div>

              <button
                onClick={() => handleDelete(doc.document_id, doc.filename)}
                disabled={deletingId === doc.document_id}
                title="Delete document"
                className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition disabled:opacity-50"
              >
                {deletingId === doc.document_id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
