import type { UIMessage } from "ai";
import type { AssistantDocument, AssistantMode, AssistantThread } from "./assistant-types";

export const ASSISTANT_THREADS_KEY = "provework:assistant:threads:v1";
export const ASSISTANT_DOCUMENTS_KEY = "provework:assistant:documents:v1";
export const ASSISTANT_STORAGE_EVENT = "provework:assistant-storage";
const ASSISTANT_DRAFT_PREFIX = "provework:assistant:draft:";

function emitStorageChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(ASSISTANT_STORAGE_EVENT));
  }
}

function isThread(value: unknown): value is AssistantThread {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record["id"] === "string"
    && typeof record["title"] === "string"
    && typeof record["updatedAt"] === "string"
    && (record["mode"] === "qa" || record["mode"] === "rag" || record["mode"] === "agent")
    && Array.isArray(record["messages"])
    && typeof record["activities"] === "object"
    && record["activities"] !== null;
}

function isDocument(value: unknown): value is AssistantDocument {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record["id"] === "string"
    && typeof record["name"] === "string"
    && typeof record["mediaType"] === "string"
    && typeof record["text"] === "string"
    && typeof record["addedAt"] === "string";
}

export function readAssistantThreads(): AssistantThread[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(ASSISTANT_THREADS_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isThread).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function readAssistantDocuments(): AssistantDocument[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(ASSISTANT_DOCUMENTS_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter(isDocument) : [];
  } catch {
    return [];
  }
}

export function createAssistantThread(id: string, now = new Date().toISOString()): AssistantThread {
  return {
    id,
    title: "Percakapan baru",
    updatedAt: now,
    mode: "qa",
    messages: [],
    activities: {},
  };
}

export function saveAssistantThread(thread: AssistantThread): boolean {
  if (typeof window === "undefined") return false;
  const next = [thread, ...readAssistantThreads().filter((item) => item.id !== thread.id)]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  try {
    window.localStorage.setItem(ASSISTANT_THREADS_KEY, JSON.stringify(next));
    emitStorageChange();
    return true;
  } catch {
    return false;
  }
}

export function removeAssistantThread(id: string): boolean {
  if (typeof window === "undefined") return false;
  const next = readAssistantThreads().filter((thread) => thread.id !== id);
  try {
    window.localStorage.setItem(ASSISTANT_THREADS_KEY, JSON.stringify(next));
    emitStorageChange();
    return true;
  } catch {
    return false;
  }
}

export function saveAssistantDocument(document: AssistantDocument): boolean {
  if (typeof window === "undefined") return false;
  const next = [document, ...readAssistantDocuments().filter((item) => item.id !== document.id)];
  try {
    window.localStorage.setItem(ASSISTANT_DOCUMENTS_KEY, JSON.stringify(next));
    emitStorageChange();
    return true;
  } catch {
    return false;
  }
}

export function removeAssistantDocument(id: string): boolean {
  if (typeof window === "undefined") return false;
  const next = readAssistantDocuments().filter((document) => document.id !== id);
  try {
    window.localStorage.setItem(ASSISTANT_DOCUMENTS_KEY, JSON.stringify(next));
    emitStorageChange();
    return true;
  } catch {
    return false;
  }
}

export function saveAssistantDraft(threadId: string, text: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(`${ASSISTANT_DRAFT_PREFIX}${threadId}`, text);
    return true;
  } catch {
    return false;
  }
}

export function consumeAssistantDraft(threadId: string): string | null {
  if (typeof window === "undefined") return null;
  const key = `${ASSISTANT_DRAFT_PREFIX}${threadId}`;
  try {
    const draft = window.localStorage.getItem(key);
    window.localStorage.removeItem(key);
    return draft;
  } catch {
    return null;
  }
}

export const isAssistantMode = (value: unknown): value is AssistantMode =>
  value === "qa" || value === "rag" || value === "agent";

export function createTextMessage(role: "user" | "assistant", text: string, id: string): UIMessage {
  return { id, role, parts: [{ type: "text", text }] };
}

export async function extractAssistantDocument(file: File): Promise<AssistantDocument> {
  const extension = file.name.split(".").pop()?.toLocaleLowerCase("en-US") ?? "";
  const allowed = new Set(["pdf", "txt", "md", "markdown", "csv", "json"]);
  if (!allowed.has(extension)) {
    throw new Error("Gunakan file PDF, TXT, Markdown, CSV, atau JSON.");
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Ukuran file maksimal 5 MB.");
  }

  let text = "";
  if (extension === "pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
    const loadingTask = pdfjs.getDocument({ data: await file.arrayBuffer() });
    const pdf = await loadingTask.promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" "));
    }
    await loadingTask.destroy();
    text = pages.join("\n");
  } else {
    text = await file.text();
  }

  const cleanText = text.replace(/\u0000/g, "").trim();
  if (!cleanText) {
    throw new Error("Teks tidak ditemukan. PDF hasil scan belum dapat dibaca.");
  }
  if (cleanText.length > 120_000) {
    throw new Error("Dokumen terlalu panjang untuk penyimpanan browser. Gunakan file di bawah 120.000 karakter.");
  }

  return {
    id: crypto.randomUUID(),
    name: file.name,
    mediaType: file.type || (extension === "pdf" ? "application/pdf" : "text/plain"),
    text: cleanText,
    addedAt: new Date().toISOString(),
  };
}