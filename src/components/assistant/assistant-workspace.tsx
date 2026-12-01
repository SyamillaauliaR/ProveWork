import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { BookOpen, Bot, MessageCircle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button } from "@/components/kit";
import logoIcon from "@/assets/logo-icon-a.png";
import { useStore } from "@/lib/store";
import type { AssistantConnectionStatus, AssistantDocument, AssistantThread } from "@/lib/assistant-types";
import { readGroqConnectionStatus } from "@/lib/groq-client";
import {
  ASSISTANT_DOCUMENTS_KEY,
  ASSISTANT_STORAGE_EVENT,
  ASSISTANT_THREADS_KEY,
  createAssistantThread,
  readAssistantDocuments,
  readAssistantThreads,
  removeAssistantDocument,
  removeAssistantThread,
  saveAssistantDocument,
  saveAssistantDraft,
  saveAssistantThread,
} from "@/lib/assistant-storage";
import { AssistantWorkspaceProvider } from "./assistant-context";
import { DocumentUploadButton } from "./document-upload-button";

export function AssistantWorkspace() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { tasks } = useStore();
  const [ready, setReady] = useState(false);
  const [threads, setThreads] = useState<AssistantThread[]>([]);
  const [documents, setDocuments] = useState<AssistantDocument[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<AssistantConnectionStatus>({
    state: "checking",
    message: "Memeriksa koneksi Groq…",
  });
  const routeParts = pathname.split("/").filter(Boolean);
  const activeThreadId = routeParts[0] === "assistant" ? routeParts[1] ?? null : null;

  const refreshStorage = useCallback(() => {
    const nextThreads = readAssistantThreads();
    const nextDocuments = readAssistantDocuments();
    setThreads((prev) => (JSON.stringify(prev) === JSON.stringify(nextThreads) ? prev : nextThreads));
    setDocuments((prev) => (JSON.stringify(prev) === JSON.stringify(nextDocuments) ? prev : nextDocuments));
    setReady(true);
  }, []);

  const refreshConnectionStatus = useCallback(async () => {
    setConnectionStatus({ state: "checking", message: "Memeriksa koneksi Groq…" });
    try {
      setConnectionStatus(await readGroqConnectionStatus());
    } catch {
      setConnectionStatus({
        state: "error",
        message: "Pemeriksaan koneksi gagal. Pastikan Lovable Cloud dapat dijangkau lalu coba lagi.",
      });
    }
  }, []);

  useEffect(() => {
    void refreshConnectionStatus();
  }, [refreshConnectionStatus]);

  useEffect(() => {
    refreshStorage();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === ASSISTANT_THREADS_KEY || event.key === ASSISTANT_DOCUMENTS_KEY) {
        refreshStorage();
      }
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(ASSISTANT_STORAGE_EVENT, refreshStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(ASSISTANT_STORAGE_EVENT, refreshStorage);
    };
  }, [refreshStorage]);

  const createThread = useCallback((initialPrompt?: string) => {
    const thread = createAssistantThread(crypto.randomUUID());
    if (!saveAssistantThread(thread)) {
      toast.error("Percakapan tidak dapat disimpan di browser ini.");
      return null;
    }
    if (initialPrompt && !saveAssistantDraft(thread.id, initialPrompt)) {
      removeAssistantThread(thread.id);
      toast.error("Pertanyaan awal tidak dapat disimpan.");
      return null;
    }
    setThreads(readAssistantThreads());
    return thread;
  }, []);

  const saveThread = useCallback((thread: AssistantThread) => {
    const saved = saveAssistantThread(thread);
    if (saved) setThreads(readAssistantThreads());
    return saved;
  }, []);

  const deleteThread = useCallback((id: string) => {
    const deleted = removeAssistantThread(id);
    if (deleted) {
      setThreads(readAssistantThreads());
      if (activeThreadId === id) void navigate({ to: "/assistant" });
    }
    return deleted;
  }, [activeThreadId, navigate]);

  const addDocument = useCallback((document: AssistantDocument) => {
    const saved = saveAssistantDocument(document);
    if (saved) setDocuments(readAssistantDocuments());
    return saved;
  }, []);

  const deleteDocument = useCallback((id: string) => {
    const deleted = removeAssistantDocument(id);
    if (deleted) setDocuments(readAssistantDocuments());
    return deleted;
  }, []);

  const value = useMemo(() => ({
    ready,
    threads,
    documents,
    tasks,
    connectionStatus,
    setConnectionStatus,
    createThread,
    saveThread,
    deleteThread,
    addDocument,
    deleteDocument,
  }), [ready, threads, documents, tasks, connectionStatus, createThread, saveThread, deleteThread, addDocument, deleteDocument]);

  const modelTone = connectionStatus.state === "connected"
    ? "success"
    : connectionStatus.state === "missing"
      ? "warning"
      : connectionStatus.state === "error"
        ? "danger"
        : "muted";
  const modelLabel = connectionStatus.state === "connected"
    ? "Groq terhubung"
    : connectionStatus.state === "missing"
      ? "API key belum tersedia"
      : connectionStatus.state === "error"
        ? "Koneksi Groq bermasalah"
        : "Memeriksa Groq…";

  const startConversation = (prompt?: string) => {
    const thread = createThread(prompt);
    if (thread) void navigate({ to: "/assistant/$threadId", params: { threadId: thread.id } });
  };

  return (
    <AssistantWorkspaceProvider value={value}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src={logoIcon} alt="ProveWork" width={40} height={40} className="h-10 w-10 rounded-md" />
          <div>
            <p className="text-xs font-semibold text-primary">RUANG KERJA</p>
            <h1 className="font-display text-2xl font-bold">Asisten ProveWork</h1>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span title={connectionStatus.message}><Badge tone={modelTone}>{modelLabel}</Badge></span>
          <Button
            type="button"
            variant="ghost"
            className="h-8 w-8 px-0 py-0"
            aria-label="Periksa koneksi Groq"
            title="Periksa koneksi Groq"
            disabled={connectionStatus.state === "checking"}
            onClick={() => void refreshConnectionStatus()}
          >
            <RefreshCw className={`h-4 w-4 ${connectionStatus.state === "checking" ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="mb-3 border-y border-border px-3 py-2 text-xs text-muted-foreground">
        Riwayat dan dokumen tersimpan di browser ini; sinkronisasi Cloud belum diaktifkan.
      </div>

      {(connectionStatus.state === "missing" || connectionStatus.state === "error") && (
        <div role="alert" className="mb-3 border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {connectionStatus.message}
        </div>
      )}

      <div className="grid min-h-[min(72vh,760px)] overflow-hidden rounded-lg border border-border bg-card/30 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className={[
          "min-w-0 flex-col border-b border-border lg:flex lg:border-b-0 lg:border-r",
          activeThreadId ? "hidden" : "flex",
        ].join(" ")} aria-label="Riwayat dan dokumen">
          <div className="border-b border-border p-3">
            <Button className="w-full justify-start" onClick={() => startConversation()}>
              <Plus className="h-4 w-4" />Percakapan baru
            </Button>
          </div>

          <section className="min-h-0 flex-1 overflow-y-auto px-3 py-4" aria-labelledby="assistant-history-title">
            <div className="mb-2 flex items-center justify-between">
              <h2 id="assistant-history-title" className="text-xs font-semibold uppercase text-muted-foreground">Percakapan</h2>
              <span className="font-mono text-xs text-muted-foreground">{threads.length}</span>
            </div>
            {!ready ? (
              <p className="py-3 text-sm text-muted-foreground">Memuat…</p>
            ) : threads.length === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Belum ada percakapan.</p>
            ) : (
              <ul className="space-y-1">
                {threads.map((thread) => (
                  <li key={thread.id} className="flex min-w-0 items-center gap-1">
                    <Button
                      type="button"
                      variant={activeThreadId === thread.id ? "secondary" : "ghost"}
                      className="h-auto min-w-0 flex-1 justify-start px-2.5 py-2 text-left"
                      onClick={() => void navigate({ to: "/assistant/$threadId", params: { threadId: thread.id } })}
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 truncate">{thread.title}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-8 w-8 shrink-0 p-0 text-muted-foreground hover:text-destructive"
                      aria-label={`Hapus ${thread.title}`}
                      title="Hapus percakapan"
                      onClick={() => {
                        if (deleteThread(thread.id)) toast.success("Percakapan dihapus.");
                        else toast.error("Percakapan tidak dapat dihapus.");
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-border px-3 py-4" aria-labelledby="assistant-documents-title">
            <div className="mb-2 flex items-center justify-between">
              <h2 id="assistant-documents-title" className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5" />Sumber
              </h2>
              <span className="font-mono text-xs text-muted-foreground">{documents.length}</span>
            </div>
            <DocumentUploadButton />
            {documents.length > 0 && (
              <ul className="mt-2 max-h-36 space-y-1 overflow-y-auto">
                {documents.map((document) => (
                  <li key={document.id} className="flex min-w-0 items-center gap-2 py-1 text-xs">
                    <span className="min-w-0 flex-1 truncate" title={document.name}>{document.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-7 w-7 shrink-0 p-0 text-muted-foreground hover:text-destructive"
                      aria-label={`Hapus dokumen ${document.name}`}
                      title="Hapus dokumen"
                      onClick={() => {
                        if (deleteDocument(document.id)) toast.success("Dokumen dihapus dari pencarian.");
                        else toast.error("Dokumen tidak dapat dihapus.");
                      }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>

        <main className="flex min-h-[60vh] min-w-0 flex-col lg:min-h-0">
          {activeThreadId ? <Outlet /> : <AssistantWelcome onStart={startConversation} />}
        </main>
      </div>
    </AssistantWorkspaceProvider>
  );
}

function AssistantWelcome({ onStart }: { onStart: (prompt?: string) => void }) {
  const suggestions = [
    "Apa itu ProveWork?",
    "Bagaimana cara memeriksa atestasi?",
    "Tampilkan tugas yang tersedia",
  ];

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center">
      <img src={logoIcon} alt="" width={56} height={56} className="h-14 w-14 rounded-lg" />
      <h2 className="mt-5 max-w-xl font-display text-2xl font-bold">Tanya tentang ProveWork</h2>
      <p className="mt-2 max-w-lg text-sm text-muted-foreground">
        Pilih cara pencarian, sertakan dokumen, dan telusuri informasi tugas atau atestasi.
      </p>
      <div className="mt-6 grid w-full max-w-lg gap-2 sm:grid-cols-2">
        {suggestions.map((prompt) => (
          <Button key={prompt} type="button" variant="secondary" className="h-auto min-h-10 justify-start whitespace-normal text-left" onClick={() => onStart(prompt)}>
            <Bot className="h-4 w-4 shrink-0 text-primary" />{prompt}
          </Button>
        ))}
      </div>
    </div>
  );
}