import { describe, expect, it } from "vitest";
import { buildAssistantSources, createLocalAssistantReply, searchAssistantSources } from "@/lib/assistant-search";
import type { AssistantDocument } from "@/lib/assistant-types";

describe("ProveWork assistant retrieval", () => {
  it("finds ProveWork guidance for verification questions", () => {
    const hits = searchAssistantSources("bagaimana memeriksa atestasi", buildAssistantSources([], []));

    expect(hits.some((hit) => hit.id === "guide-verify")).toBe(true);
  });

  it("retrieves content from uploaded documents", () => {
    const document: AssistantDocument = {
      id: "doc-1",
      name: "panduan-dana.txt",
      mediaType: "text/plain",
      text: "Penggantian biaya perjalanan diproses setelah formulir disetujui oleh pengelola.",
      addedAt: "2026-11-24T12:00:00.000Z",
    };
    const hits = searchAssistantSources("penggantian biaya perjalanan", buildAssistantSources([], [document]));

    expect(hits[0]?.title).toBe("panduan-dana.txt");
    expect(hits[0]?.excerpt).toContain("formulir disetujui");
  });

  it("uses the task lookup action in agent mode", () => {
    const task = {
      id: "task-1",
      title: "Desain halaman produk",
      description: "Buat desain produk sederhana.",
      rubric: [{ criterion: "Kejelasan", weight: 100 }],
      employer: "public",
      status: "open" as const,
      createdAt: "2026-11-24T12:00:00.000Z",
    };
    const reply = createLocalAssistantReply("tugas desain produk", "agent", buildAssistantSources([task], []));

    expect(reply.toolName).toBe("find_tasks");
    expect(reply.hits.some((hit) => hit.id === "task-task-1")).toBe(true);
  });
});