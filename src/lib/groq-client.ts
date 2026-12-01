import type { AssistantConnectionStatus, GroqChatInput } from "./assistant-types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function responseError(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload["error"] === "string") return payload["error"];
  return fallback;
}

export async function readGroqConnectionStatus(): Promise<AssistantConnectionStatus> {
  const response = await fetch("/api/groq-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "status" }),
  });
  const payload = await readJson(response);
  if (!response.ok) {
    return { state: "error", message: responseError(payload, "Pemeriksaan koneksi Groq gagal.") };
  }
  if (isRecord(payload)
    && (payload["state"] === "connected" || payload["state"] === "missing" || payload["state"] === "error")
    && typeof payload["message"] === "string") {
    return { state: payload["state"], message: payload["message"] };
  }
  return { state: "error", message: "Pemeriksaan koneksi Groq mengirim hasil yang tidak valid." };
}

export async function sendGroqChat(input: GroqChatInput, signal?: AbortSignal): Promise<string> {
  const response = await fetch("/api/groq-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "chat", ...input }),
    ...(signal ? { signal } : {}),
  });
  const payload = await readJson(response);
  if (!response.ok) {
    throw new Error(responseError(payload, "Permintaan ke Groq gagal. Periksa koneksi lalu coba lagi."));
  }
  if (!isRecord(payload) || typeof payload["text"] !== "string" || !payload["text"].trim()) {
    throw new Error("Groq tidak mengirim jawaban yang dapat dibaca. Coba lagi.");
  }
  return payload["text"].trim();
}