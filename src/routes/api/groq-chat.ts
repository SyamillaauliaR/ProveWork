import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { inspectGroqConnection, requestGroqChat } from "@/lib/groq-chat.server";

const statusRequestSchema = z.object({ action: z.literal("status") });
const chatRequestSchema = z.object({
  action: z.literal("chat"),
  mode: z.enum(["qa", "rag", "agent"]),
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().min(1).max(4_000),
  })).min(1).max(16),
  sources: z.array(z.object({
    title: z.string().min(1).max(200),
    excerpt: z.string().max(1_400),
    kind: z.enum(["guide", "task", "document"]),
  })).max(6),
});
const requestSchema = z.discriminatedUnion("action", [statusRequestSchema, chatRequestSchema]);

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/api/groq-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!isSameOrigin(request)) {
          return Response.json({ error: "Permintaan harus berasal dari aplikasi ProveWork." }, { status: 403 });
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "Isi permintaan tidak valid." }, { status: 400 });
        }

        const parsed = requestSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json({ error: "Format percakapan tidak valid atau terlalu panjang." }, { status: 400 });
        }

        const apiKey = process.env["GROQ_API_KEY"];
        if (!apiKey) {
          const message = "Secret GROQ_API_KEY tidak ditemukan di server. Tambahkan melalui Secrets lalu periksa ulang.";
          return parsed.data.action === "status"
            ? Response.json({ state: "missing", message })
            : Response.json({ error: message }, { status: 503 });
        }

        if (parsed.data.action === "status") {
          return Response.json(await inspectGroqConnection(apiKey));
        }

        try {
          const text = await requestGroqChat(apiKey, parsed.data, fetch, request.signal);
          return Response.json({ text });
        } catch (error) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          const message = error instanceof Error
            ? error.message
            : "Terjadi kesalahan saat menghubungi Groq. Coba lagi.";
          return Response.json({ error: message }, { status: 502 });
        }
      },
    },
  },
});