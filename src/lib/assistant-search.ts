import type { Task } from "./types";
import type {
  AssistantCitation,
  AssistantDocument,
  AssistantMode,
  AssistantSourceKind,
} from "./assistant-types";

export interface AssistantSource {
  id: string;
  title: string;
  kind: AssistantSourceKind;
  content: string;
}

export interface AssistantHit extends AssistantCitation {
  score: number;
}

const stopWords = new Set([
  "apa", "apakah", "bagaimana", "di", "dan", "dari", "dengan", "ini", "itu",
  "ke", "yang", "untuk", "saya", "anda", "bisa", "ada", "adalah", "atau", "cara",
  "the", "and", "for", "how", "what", "with", "your", "you",
]);

const guideSources: AssistantSource[] = [
  {
    id: "guide-overview",
    title: "Tentang ProveWork",
    kind: "guide",
    content: "ProveWork membantu pekerja baru membuktikan pengalaman mikro melalui micro-tugas, bukti kerja, rubrik penilaian, dan atestasi. Pemberi tugas mengonfirmasi hasil. Prototype ini memakai data demo dan jaringan Solana devnet.",
  },
  {
    id: "guide-create-task",
    title: "Membuat micro-tugas",
    kind: "guide",
    content: "Pemberi tugas dapat menerbitkan micro-tugas dengan judul, deskripsi, dan rubrik yang jelas. Rubrik berisi 1 sampai 6 kriteria dengan total bobot 100 persen. Tugas yang berstatus dibuka menerima bukti baru.",
  },
  {
    id: "guide-submit-proof",
    title: "Mengirim dan meninjau bukti",
    kind: "guide",
    content: "Talenta memilih tugas yang dibuka, menuliskan nama tampilan privat, menjelaskan bukti kerja, dan dapat menambahkan tautan. Pemberi tugas meninjau bukti dan skor. Nama dan isi bukti tidak dicatat di blockchain.",
  },
  {
    id: "guide-attestation",
    title: "Skor dan atestasi",
    kind: "guide",
    content: "Skor 85 atau lebih mendapat level Gold, 70 sampai 84 mendapat Silver, dan 55 sampai 69 mendapat Bronze. Skor di bawah 55 belum memenuhi ambang atestasi. Atestasi publik menampilkan hash, level, status, dan timestamp; data bukti mentah tetap privat. Penilaian AI di prototype ini masih simulasi.",
  },
  {
    id: "guide-verify",
    title: "Memeriksa atestasi",
    kind: "guide",
    content: "Atestasi dapat diperiksa memakai kode PW-XXXXXX atau alamat wallet. Halaman verifikasi hanya menampilkan informasi publik seperti pengalaman, level, hash, status, dan timestamp.",
  },
];

function tokens(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("id-ID")
    .match(/[a-z0-9]+/g)
    ?.filter((word) => word.length > 1 && !stopWords.has(word)) ?? [];
}

export function splitDocumentIntoChunks(text: string, chunkSize = 900, overlap = 120): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const safeSize = Math.max(200, chunkSize);
  const safeOverlap = Math.min(Math.max(0, overlap), safeSize - 1);
  const chunks: string[] = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(clean.length, start + safeSize);
    if (end < clean.length) {
      const boundary = clean.lastIndexOf(" ", end);
      if (boundary > start + safeSize * 0.6) end = boundary;
    }
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = Math.max(start + 1, end - safeOverlap);
  }

  return chunks;
}

export function buildAssistantSources(tasks: Task[], documents: AssistantDocument[]): AssistantSource[] {
  const taskSources = tasks.map((task) => ({
    id: `task-${task.id}`,
    title: task.title,
    kind: "task" as const,
    content: [
      `Micro-tugas ${task.status === "open" ? "dibuka" : "ditutup"}.`,
      task.description,
      ...task.rubric.map((item) => `${item.criterion}: bobot ${item.weight} persen`),
    ].join(" "),
  }));

  const documentSources = documents.flatMap((document) =>
    splitDocumentIntoChunks(document.text).map((content, index) => ({
      id: `document-${document.id}-${index + 1}`,
      title: document.name,
      kind: "document" as const,
      content,
    })),
  );

  return [...guideSources, ...taskSources, ...documentSources];
}

export function searchAssistantSources(
  query: string,
  sources: AssistantSource[],
  limit = 4,
): AssistantHit[] {
  const queryTerms = [...new Set(tokens(query))];
  if (queryTerms.length === 0) return [];

  return sources
    .map((source) => {
      const sourceTerms = new Set(tokens(`${source.title} ${source.content}`));
      const matched = queryTerms.filter((term) => sourceTerms.has(term));
      const score = matched.length / queryTerms.length;
      const excerpt = source.content.length > 280
        ? `${source.content.slice(0, 277).trimEnd()}…`
        : source.content;
      return {
        id: source.id,
        title: source.title,
        excerpt,
        kind: source.kind,
        score,
      };
    })
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "id"))
    .slice(0, Math.max(0, limit));
}

export function shouldFindTasks(query: string): boolean {
  return /\b(tugas|pekerjaan|micro.?tugas|task|lowongan)\b/i.test(query);
}

export function createLocalAssistantReply(
  query: string,
  mode: AssistantMode,
  sources: AssistantSource[],
): { text: string; hits: AssistantHit[]; toolName: "search_knowledge" | "find_tasks" } {
  const hits = searchAssistantSources(query, sources, mode === "agent" ? 5 : 3);
  const isTaskSearch = mode === "agent" && shouldFindTasks(query);
  const toolName = isTaskSearch ? "find_tasks" : "search_knowledge";

  if (hits.length === 0) {
    return {
      text: "Saya belum menemukan informasi yang cukup di panduan, daftar tugas, atau dokumen yang tersedia. Coba kata kunci lain atau tambahkan dokumen yang relevan.",
      hits,
      toolName,
    };
  }

  const lead = isTaskSearch
    ? "Saya menelusuri daftar tugas ProveWork. Berikut hasil yang paling sesuai:"
    : mode === "rag"
      ? "Berikut jawaban berdasarkan bagian sumber yang paling relevan:"
      : mode === "agent"
        ? "Saya mencari informasi ProveWork dan dokumen yang tersedia. Temuan terdekat:"
        : "Berikut informasi ProveWork yang paling relevan:";
  const excerpts = hits.map((hit) => `**${hit.title}**\n${hit.excerpt}`);

  return { text: `${lead}\n\n${excerpts.join("\n\n")}`, hits, toolName };
}