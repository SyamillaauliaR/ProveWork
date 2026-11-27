import { createFileRoute } from "@tanstack/react-router";
import { AssistantWorkspace } from "@/components/assistant/assistant-workspace";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [
    { title: "Asisten ProveWork — ProveWork" },
    { name: "description", content: "Tanya tentang ProveWork, telusuri micro-tugas, dan cari isi dokumen yang Anda unggah." },
    { property: "og:title", content: "Asisten ProveWork" },
    { property: "og:description", content: "Asisten untuk pertanyaan, pencarian tugas, dan dokumen Anda." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AssistantWorkspace,
});
